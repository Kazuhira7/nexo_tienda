-- 030_cobros_y_cuadre.sql — cobros por cuenta, pagos divididos y comisión del POS.
-- Aplicada el 3 de diciembre de 2026 con permiso del dueño (Supabase MCP).
--
-- Para que cualquier tienda o colectivo cuadre su quincena sin hojas aparte:
-- 1) organizations.transfer_accounts: las cuentas a donde le transfieren (p. ej. una por persona).
--    Vacío = una sola cuenta; la venta queda como «Transferencia» sin más.
-- 2) organizations.card_fee_rate: % que cobra el banco por pago con tarjeta y que el colectivo
--    le descuenta a cada marca sobre lo que vendió con tarjeta (0 = lo asume la tienda).
-- 3) sale_payments: cómo se pagó cada venta (forma, monto y cuenta). Una fila por forma de pago,
--    así una venta mixta dice cuánto fue en efectivo, con tarjeta y a qué cuenta.
--    Ventas anteriores no tienen filas: los reportes usan sales.payment_method como antes.
-- 4) settlements guarda la venta con tarjeta, el % y la comisión del POS de cada liquidación.
-- 5) register_sale recibe p_payments (opcional): la app vieja sigue funcionando igual.
-- Solo agrega columnas, una tabla y una versión nueva de register_sale; no cambia ventas existentes.

begin;

-- 1–2) Configuración de cobros del negocio
alter table organizations
  add column if not exists transfer_accounts text[] not null default '{}',
  add column if not exists card_fee_rate numeric(5,2) not null default 0;
alter table organizations drop constraint if exists organizations_transfer_accounts_check;
alter table organizations add constraint organizations_transfer_accounts_check
  check (cardinality(transfer_accounts) <= 8);
alter table organizations drop constraint if exists organizations_card_fee_rate_check;
alter table organizations add constraint organizations_card_fee_rate_check
  check (card_fee_rate >= 0 and card_fee_rate <= 20);
grant update (transfer_accounts, card_fee_rate) on organizations to authenticated;

-- 3) Pagos de cada venta
create table if not exists sale_payments (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  sale_id         uuid not null references sales(id) on delete cascade,
  method          payment_method not null,
  amount          numeric(12,2) not null,
  account         text,
  created_at      timestamptz not null default now(),
  constraint sale_payments_method_check  check (method <> 'mixed'),
  constraint sale_payments_amount_check  check (amount > 0),
  constraint sale_payments_account_check check (
    account is null or (method = 'transfer' and length(account) between 1 and 40)
  )
);
create index if not exists sale_payments_sale_idx on sale_payments(sale_id);
create index if not exists sale_payments_org_idx  on sale_payments(organization_id, created_at);

alter table sale_payments enable row level security;
drop policy if exists sale_payments_owner_read on sale_payments;
create policy sale_payments_owner_read on sale_payments for select
  using (current_role_is_owner() and organization_id = current_org_id());
drop policy if exists sale_payments_superadmin_all on sale_payments;
create policy sale_payments_superadmin_all on sale_payments for all
  using (is_superadmin()) with check (is_superadmin());
-- Se escribe solo desde register_sale (security definer)
revoke all on sale_payments from anon;
revoke insert, update, delete on sale_payments from authenticated;
grant select on sale_payments to authenticated;

-- 4) Comisión del POS en cada liquidación
alter table settlements
  add column if not exists card_sales      numeric(12,2) not null default 0,
  add column if not exists card_fee_rate   numeric(5,2)  not null default 0,
  add column if not exists card_fee_amount numeric(12,2) not null default 0;

-- 5) register_sale con pagos
drop function if exists register_sale(uuid, payment_method, uuid, jsonb, uuid);

create or replace function register_sale(
  p_customer_id     uuid,
  p_payment_method  payment_method,
  p_sold_by         uuid,               -- ignorado: el vendedor es auth.uid()
  p_items           jsonb,
  p_organization_id uuid default null,  -- ignorado: la org es current_org_id()
  p_payments        jsonb default null  -- [{method, amount, account}]; null = todo con p_payment_method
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
begin
  if v_org is null or not current_role_is_owner() then raise exception 'Sin permiso para registrar ventas'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'La venta no tiene productos';
  end if;
  if p_customer_id is not null then
    perform 1 from customers where id = p_customer_id and organization_id = v_org;
    if not found then raise exception 'Cliente no encontrado'; end if;
  end if;

  perform pg_advisory_xact_lock(hashtext(v_org::text));
  select coalesce(max(sale_number), 0) + 1 into v_next_num from sales where organization_id = v_org;

  insert into sales (customer_id, payment_method, sold_by, subtotal, discount_total, total, organization_id, sale_number)
  values (p_customer_id, p_payment_method, auth.uid(), 0, 0, 0, v_org, v_next_num)
  returning id into v_sale_id;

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
    if v_stock < v_qty then raise exception 'Stock insuficiente para el producto %', v_item->>'product_id'; end if;

    insert into sale_items (sale_id, product_id, brand_id, quantity, unit_price, discount, line_total, organization_id)
    values (v_sale_id, (v_item->>'product_id')::uuid, v_brand_id, v_qty, v_price, v_disc, v_price * v_qty - v_disc, v_org);

    update products
    set stock_quantity = stock_quantity - v_qty, updated_at = now()
    where id = (v_item->>'product_id')::uuid and organization_id = v_org;

    v_subtotal := v_subtotal + v_price * v_qty;
    v_discount := v_discount + v_disc;
  end loop;

  v_total := v_subtotal - v_discount;
  update sales set subtotal = v_subtotal, discount_total = v_discount, total = v_total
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
        if v_method_txt is null or v_method_txt not in ('cash', 'pos', 'transfer') then
          raise exception 'Elige efectivo, tarjeta o transferencia';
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
  end if;

  return v_sale_id;
end;
$$;

revoke execute on function register_sale(uuid, payment_method, uuid, jsonb, uuid, jsonb) from public, anon;
grant  execute on function register_sale(uuid, payment_method, uuid, jsonb, uuid, jsonb) to authenticated;

commit;
