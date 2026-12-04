-- 031_kardex.sql — kardex: cada cambio de existencias queda registrado.
-- Aplicada el 4 de diciembre de 2026 con permiso del dueño (Supabase MCP).
--
-- 1) inventory_movements: una fila por movimiento (inicial, entrada, venta, anulación, ajuste, retiro,
--    importación) con cantidad (+ entra, − sale), saldo después del movimiento, costo, nota, venta y quién.
--    Las filas no se editan ni se borran (solo se crean desde el trigger).
-- 2) Trigger en products: cualquier cambio de stock_quantity —venta, anulación, ajuste, edición,
--    importación— crea su movimiento. Nada cambia las existencias sin dejar rastro.
--    El tipo y la nota llegan en la misma operación: columnas transitorias move_kind/move_note/move_cost
--    (siempre vacías en reposo) o, dentro de una función, set_config('ventti.move_kind', …).
-- 3) stock_move(): entrada, ajuste o retiro con motivo; bloquea la fila (sin carreras) y en una entrada
--    con costo recalcula el costo promedio ponderado del producto.
-- 4) register_sale y cancel_sale marcan sus movimientos como «venta» y «anulación» con su venta.
-- 5) Saldo inicial: cada producto con existencias arranca con un movimiento «inicial» por su saldo de hoy.

begin;

-- 1) Movimientos
create table if not exists inventory_movements (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  -- Diferida: el trigger BEFORE INSERT registra el movimiento antes de que exista la fila del producto
  product_id      uuid not null references products(id) on delete cascade deferrable initially deferred,
  brand_id        uuid references brands(id) on delete set null,
  kind            text not null,
  quantity        integer not null,
  balance         integer not null,
  unit_cost       numeric(12,2),
  note            text,
  sale_id         uuid references sales(id) on delete set null,
  created_by      uuid,
  created_at      timestamptz not null default clock_timestamp(),  -- distinct times inside one sale keep the order
  constraint inventory_movements_kind_check
    check (kind in ('inicial', 'entrada', 'venta', 'anulacion', 'ajuste', 'retiro', 'importacion')),
  constraint inventory_movements_quantity_check check (quantity <> 0),
  constraint inventory_movements_note_check check (note is null or length(note) <= 200)
);
create index if not exists inventory_movements_product_idx on inventory_movements(product_id, created_at desc);
create index if not exists inventory_movements_org_idx on inventory_movements(organization_id, created_at desc);
create index if not exists inventory_movements_brand_idx on inventory_movements(brand_id, created_at desc);

alter table inventory_movements enable row level security;
drop policy if exists inventory_movements_owner_read on inventory_movements;
create policy inventory_movements_owner_read on inventory_movements for select
  using (current_role_is_owner() and organization_id = current_org_id());
drop policy if exists inventory_movements_brand_read on inventory_movements;
create policy inventory_movements_brand_read on inventory_movements for select
  using (brand_id = current_brand_id() and organization_id = current_org_id());
drop policy if exists inventory_movements_superadmin_all on inventory_movements;
create policy inventory_movements_superadmin_all on inventory_movements for all
  using (is_superadmin()) with check (is_superadmin());
revoke all on inventory_movements from anon;
revoke insert, update, delete, truncate on inventory_movements from authenticated;
grant select on inventory_movements to authenticated;

-- 2) Columnas transitorias y trigger
alter table products
  add column if not exists move_kind text,
  add column if not exists move_note text,
  add column if not exists move_cost numeric(12,2);

create or replace function log_stock_movement()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_delta integer;
  v_kind  text;
  v_note  text;
  v_sale  uuid;
  v_fn    text := nullif(current_setting('ventti.move_kind', true), '');
begin
  -- «venta» y «anulación» solo las escriben register_sale y cancel_sale
  if new.move_kind in ('venta', 'anulacion') then
    raise exception 'Ese movimiento solo se registra desde una venta';
  end if;
  if new.move_kind is not null and new.move_kind not in ('inicial', 'entrada', 'ajuste', 'retiro', 'importacion') then
    raise exception 'Tipo de movimiento no válido';
  end if;

  v_delta := case when tg_op = 'INSERT' then coalesce(new.stock_quantity, 0)
                  else new.stock_quantity - old.stock_quantity end;
  if v_delta <> 0 then
    v_kind := coalesce(v_fn, new.move_kind, case when tg_op = 'INSERT' then 'inicial' else 'ajuste' end);
    v_note := nullif(btrim(coalesce(new.move_note, current_setting('ventti.move_note', true), '')), '');
    if v_fn is not null then v_sale := nullif(current_setting('ventti.move_sale', true), '')::uuid; end if;
    insert into inventory_movements
      (organization_id, product_id, brand_id, kind, quantity, balance, unit_cost, note, sale_id, created_by)
    values
      (new.organization_id, new.id, new.brand_id, v_kind, v_delta, new.stock_quantity,
       coalesce(new.move_cost, new.cost), left(v_note, 200), v_sale, auth.uid());
  end if;

  new.move_kind := null;
  new.move_note := null;
  new.move_cost := null;
  return new;
end;
$$;
revoke execute on function log_stock_movement() from public, anon, authenticated;

drop trigger if exists products_stock_movement on products;
create trigger products_stock_movement
  before insert or update on products
  for each row execute function log_stock_movement();

-- 3) Entrada, ajuste o retiro desde la pantalla
create or replace function stock_move(
  p_product_id uuid,
  p_kind       text,      -- 'entrada' | 'ajuste' | 'retiro'
  p_quantity   integer,   -- entrada y retiro: > 0; ajuste: + o −
  p_note       text default null,
  p_unit_cost  numeric default null
)
returns integer language plpgsql security definer set search_path = public as $$
declare
  v_org   uuid := current_org_id();
  v_stock integer;
  v_cost  numeric(12,2);
  v_delta integer;
  v_new   integer;
  v_note  text := nullif(btrim(coalesce(p_note, '')), '');
begin
  if v_org is null or not current_role_is_owner() then raise exception 'Sin permiso para mover inventario'; end if;
  if p_kind not in ('entrada', 'ajuste', 'retiro') then raise exception 'Tipo de movimiento no válido'; end if;
  if p_quantity is null or p_quantity = 0 or abs(p_quantity) > 1000000 then raise exception 'Escribe una cantidad válida'; end if;
  if p_kind in ('entrada', 'retiro') and p_quantity < 0 then raise exception 'Escribe una cantidad mayor que cero'; end if;
  if p_kind = 'ajuste' and v_note is null then raise exception 'Escribe el motivo del ajuste'; end if;
  if v_note is not null and length(v_note) > 200 then raise exception 'La nota es muy larga (máximo 200 caracteres)'; end if;
  if p_unit_cost is not null and (p_unit_cost < 0 or p_unit_cost > 9999999999) then raise exception 'Revisa el costo'; end if;

  select stock_quantity, cost into v_stock, v_cost
  from products where id = p_product_id and organization_id = v_org
  for update;
  if not found then raise exception 'Producto no encontrado'; end if;

  v_delta := case when p_kind = 'retiro' then -p_quantity else p_quantity end;
  v_new := v_stock + v_delta;
  if v_new < 0 then raise exception 'No alcanza: hay % en existencia', v_stock; end if;

  -- Costo promedio ponderado: lo que había a su costo + lo que entra a su costo
  if p_kind = 'entrada' and p_unit_cost is not null then
    v_cost := case when v_stock > 0 and v_cost is not null
                   then round((v_stock * v_cost + p_quantity * p_unit_cost) / (v_stock + p_quantity), 2)
                   else round(p_unit_cost, 2) end;
  end if;

  update products
  set stock_quantity = v_new, cost = v_cost, updated_at = now(),
      move_kind = p_kind, move_note = v_note,
      move_cost = case when p_kind = 'entrada' then round(p_unit_cost, 2) end
  where id = p_product_id;
  return v_new;
end;
$$;
revoke execute on function stock_move(uuid, text, integer, text, numeric) from public, anon;
grant execute on function stock_move(uuid, text, integer, text, numeric) to authenticated;

-- 4) Ventas y anulaciones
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


create or replace function cancel_sale(p_sale_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_org    uuid := current_org_id();
  v_source text;
  v_item   record;
begin
  if v_org is null or not current_role_is_owner() then raise exception 'Sin permiso para anular ventas'; end if;

  select source into v_source from sales
  where id = p_sale_id and organization_id = v_org and cancelled = false
  for update;
  if not found then raise exception 'Venta no encontrada o ya fue anulada'; end if;
  if v_source = 'restaurant' then raise exception 'Los cobros del restaurante no se anulan desde ventas'; end if;

  -- Kardex: lo que vuelve al inventario queda como anulación de esta venta
  perform set_config('ventti.move_kind', 'anulacion', true);
  perform set_config('ventti.move_sale', p_sale_id::text, true);

  for v_item in select product_id, quantity from sale_items where sale_id = p_sale_id loop
    update products
    set stock_quantity = stock_quantity + v_item.quantity, updated_at = now()
    where id = v_item.product_id and organization_id = v_org;
  end loop;

  update sales set cancelled = true, cancelled_at = now() where id = p_sale_id;
end;
$$;

-- 5) Saldo inicial de cada producto con existencias
insert into inventory_movements (organization_id, product_id, brand_id, kind, quantity, balance, unit_cost, note)
select p.organization_id, p.id, p.brand_id, 'inicial', p.stock_quantity, p.stock_quantity, p.cost,
       'Saldo al activar el kardex'
from products p
where p.stock_quantity <> 0
  and not exists (select 1 from inventory_movements m where m.product_id = p.id);

commit;
