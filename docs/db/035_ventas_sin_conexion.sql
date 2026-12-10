-- 035_ventas_sin_conexion.sql — la caja sigue vendiendo sin internet.
-- La caja guarda la venta en el equipo y la sube al volver la conexión con register_sale:
--   p_client_id: código que genera la caja; si la misma venta llega dos veces, se guarda una vez.
--   p_sold_at:   la venta cuenta en la hora en que se hizo (no en la que subió), hasta 30 días atrás.
--   p_offline:   la venta ya se entregó; si faltan existencias se guarda igual (quedan en negativo)
--                y sales.stock_short la marca para que el dueño revise el inventario.
-- El número de venta se asigna al subir, en orden y sin saltos, como siempre.
-- Solo agrega: las columnas nuevas tienen valores por omisión y quien llama sin los parámetros
-- nuevos obtiene lo mismo que antes. Probada en una transacción que se deshace.
-- Aplicada en producción el 2026-12-10 con permiso del dueño.

begin;

alter table sales
  add column if not exists client_id   uuid,
  add column if not exists offline     boolean not null default false,
  add column if not exists stock_short boolean not null default false;

create unique index if not exists sales_org_client_id on sales (organization_id, client_id)
  where client_id is not null;

-- La firma cambia (3 parámetros nuevos con valor por omisión): se quita la anterior para que no haya dos
drop function if exists register_sale(uuid, payment_method, uuid, jsonb, uuid, jsonb, numeric);

create or replace function register_sale(
  p_customer_id     uuid,
  p_payment_method  payment_method,
  p_sold_by         uuid,               -- ignorado: el vendedor es auth.uid()
  p_items           jsonb,
  p_organization_id uuid default null,  -- ignorado: la org es current_org_id()
  p_payments        jsonb default null, -- [{method, amount, account}]; null = todo con p_payment_method
  p_shipping        numeric default 0,  -- envío que paga el cliente: entra al cobro, no a la venta de la marca
  p_client_id       uuid default null,  -- código que pone la caja: la misma venta enviada dos veces se guarda una vez
  p_sold_at         timestamptz default null, -- hora en que se hizo la venta sin conexión
  p_offline         boolean default false     -- venta hecha sin conexión: no se rechaza por existencias
)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_org        uuid := current_org_id();
  v_sale_id    uuid;
  v_item       jsonb;
  v_qty        int;
  v_price      numeric(12,2);
  v_disc       numeric(12,2);
  v_subtotal   numeric(12,2) := 0;
  v_discount   numeric(12,2) := 0;
  v_total      numeric(12,2);
  v_brand_id   uuid;
  v_stock      integer;
  v_next_num   integer;
  v_accounts   text[];
  v_pay        jsonb;
  v_method_txt text;
  v_method     payment_method;
  v_amount     numeric(12,2);
  v_account    text;
  v_paid       numeric(12,2) := 0;
  v_methods    payment_method[] := '{}';
  v_count      int;
  v_days       smallint;
  v_tz         text;
  v_ship       numeric(12,2) := round(coalesce(p_shipping, 0), 2);
  v_offline    boolean := coalesce(p_offline, false);
  v_at         timestamptz := now();
  v_short      boolean := false;
begin
  if v_org is null or not current_role_is_owner() then raise exception 'Sin permiso para registrar ventas'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'La venta no tiene productos';
  end if;
  if p_customer_id is not null then
    perform 1 from customers where id = p_customer_id and organization_id = v_org;
    if not found then raise exception 'Cliente no encontrado'; end if;
  end if;

  if v_ship < 0 or v_ship > 99999999 then raise exception 'Revisa el monto del envío'; end if;

  perform pg_advisory_xact_lock(hashtext(v_org::text));

  -- Ya subida (la caja reintentó): se devuelve la misma venta, sin duplicar
  if p_client_id is not null then
    select id into v_sale_id from sales where organization_id = v_org and client_id = p_client_id;
    if found then return v_sale_id; end if;
  end if;

  -- Sin conexión: la venta cuenta en el día y la hora en que se hizo (máximo 30 días atrás)
  if v_offline and p_sold_at is not null then
    v_at := least(now(), greatest(p_sold_at, now() - interval '30 days'));
  end if;
  select coalesce(max(sale_number), 0) + 1 into v_next_num from sales where organization_id = v_org;

  insert into sales (customer_id, payment_method, sold_by, subtotal, discount_total, total, organization_id, sale_number,
                     created_at, client_id, offline)
  values (p_customer_id, p_payment_method, auth.uid(), 0, 0, 0, v_org, v_next_num, v_at, p_client_id, v_offline)
  returning id into v_sale_id;

  -- Kardex: the stock changes below are recorded as this sale
  perform set_config('ventti.move_kind', 'venta', true);
  perform set_config('ventti.move_sale', v_sale_id::text, true);

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty   := (v_item->>'quantity')::int;
    v_price := (v_item->>'unit_price')::numeric;
    v_disc  := coalesce((v_item->>'discount')::numeric, 0);
    if v_qty is null or v_qty <= 0 then raise exception 'Cantidad inválida'; end if;
    if v_price is null or v_price < 0 or v_disc < 0 then raise exception 'Precio o descuento inválido'; end if;

    select stock_quantity, brand_id into v_stock, v_brand_id
    from products
    where id = (v_item->>'product_id')::uuid and organization_id = v_org
    for update;

    if v_stock is null then raise exception 'Producto no encontrado: %', v_item->>'product_id'; end if;
    -- Sin conexión la venta ya se entregó: se guarda aunque falten existencias y queda marcada
    if v_stock < v_qty then
      if not v_offline then raise exception 'Stock insuficiente para el producto %', v_item->>'product_id'; end if;
      v_short := true;
    end if;

    insert into sale_items (sale_id, product_id, brand_id, quantity, unit_price, discount, line_total, organization_id)
    values (v_sale_id, (v_item->>'product_id')::uuid, v_brand_id, v_qty, v_price, v_disc, v_price * v_qty - v_disc, v_org);

    update products
    set stock_quantity = stock_quantity - v_qty, updated_at = now()
    where id = (v_item->>'product_id')::uuid and organization_id = v_org;

    v_subtotal := v_subtotal + v_price * v_qty;
    v_discount := v_discount + v_disc;
  end loop;

  -- El envío se cobra junto con la venta, pero no es de ninguna marca ni paga comisión
  v_total := v_subtotal - v_discount + v_ship;
  update sales set subtotal = v_subtotal, discount_total = v_discount, shipping = v_ship, total = v_total,
                   stock_short = v_short
  where id = v_sale_id;

  -- Pagos (una venta en cero, p. ej. cortesía, no lleva pagos)
  if v_total > 0 then
    if p_payments is null or jsonb_typeof(p_payments) <> 'array' or jsonb_array_length(p_payments) = 0 then
      -- App anterior: un solo método por el total; «mixto» queda sin desglose
      if p_payment_method <> 'mixed' then
        insert into sale_payments (organization_id, sale_id, method, amount)
        values (v_org, v_sale_id, p_payment_method, v_total);
      end if;
    else
      select transfer_accounts into v_accounts from organizations where id = v_org;
      v_count := jsonb_array_length(p_payments);
      if v_count > 4 then raise exception 'Divide el pago en máximo 4 partes'; end if;

      for v_pay in select * from jsonb_array_elements(p_payments) loop
        v_method_txt := v_pay->>'method';
        if v_method_txt is null or v_method_txt not in ('cash', 'pos', 'transfer', 'credit') then
          raise exception 'Elige efectivo, tarjeta, transferencia o fiado';
        end if;
        v_method := v_method_txt::payment_method;
        -- Un solo pago cubre el total que calcula el servidor
        v_amount := case when v_count = 1 then v_total else round((v_pay->>'amount')::numeric, 2) end;
        if v_amount is null or v_amount <= 0 then raise exception 'Revisa los montos del pago'; end if;

        v_account := nullif(btrim(coalesce(v_pay->>'account', '')), '');
        if v_method <> 'transfer' or cardinality(v_accounts) = 0 then
          v_account := null;
        elsif v_account is null or not (v_account = any(v_accounts)) then
          raise exception 'Elige a qué cuenta entró la transferencia';
        end if;

        -- El trigger sale_payments_credit_check revisa que el fiado esté activado y haya cliente
        insert into sale_payments (organization_id, sale_id, method, amount, account)
        values (v_org, v_sale_id, v_method, v_amount, v_account);
        v_paid := v_paid + v_amount;
        if not (v_method = any(v_methods)) then v_methods := v_methods || v_method; end if;
      end loop;

      if v_paid <> v_total then
        raise exception 'Los pagos suman % y la venta es de %', v_paid, v_total;
      end if;
      update sales
        set payment_method = case when cardinality(v_methods) = 1 then v_methods[1] else 'mixed'::payment_method end
      where id = v_sale_id;
    end if;

    -- Lo fiado vence según el plazo del negocio, contado desde su día local
    if exists (select 1 from sale_payments where sale_id = v_sale_id and method = 'credit') then
      select credit_days, timezone into v_days, v_tz from organizations where id = v_org;
      update sales set credit_due = (v_at at time zone coalesce(v_tz, 'America/Managua'))::date + v_days
      where id = v_sale_id;
    end if;
  end if;

  return v_sale_id;
end;
$$;
revoke execute on function register_sale(uuid, payment_method, uuid, jsonb, uuid, jsonb, numeric, uuid, timestamptz, boolean) from public, anon;
grant execute on function register_sale(uuid, payment_method, uuid, jsonb, uuid, jsonb, numeric, uuid, timestamptz, boolean) to authenticated;

commit;
