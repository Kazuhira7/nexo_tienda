-- 032_dinero.sql — fiado (créditos a clientes), abonos, gastos y cierre de caja con córdobas y dólares.
-- Aplicada el 4 de diciembre de 2026 con permiso del dueño (Supabase MCP), en dos pasos:
-- primero el ALTER TYPE (fuera de la transacción) y luego el resto.
--
-- Todo es opcional y sirve igual a tiendas, colectivos y restaurantes:
-- 1) payment_method gana 'credit' (fiado): la venta, o una parte, queda por cobrar al cliente.
-- 2) organizations.credit_enabled / credit_days: el dueño activa el fiado en Configuración → Cobros
--    y elige el plazo. Fiar exige un cliente elegido.
-- 3) sales.credit_due: fecha en que vence lo fiado en esa venta.
-- 4) customer_payments: abonos del cliente (efectivo, tarjeta o transferencia). Se registran y anulan
--    solo con register_customer_payment / cancel_customer_payment, que no dejan abonar de más.
--    Saldo del cliente = lo fiado en ventas no anuladas − abonos no anulados (customer_balance).
-- 5) expenses: gastos del negocio por categoría; si salió de la caja, se descuenta en el cierre del día.
-- 6) cash_closures guarda el conteo en C$ y US$ con la tasa del día, los abonos y gastos en efectivo
--    y lo fiado del día. counted_cash sigue siendo el total contado en córdobas.
-- 7) register_sale acepta partes 'credit'; cancel_sale no deja anular una venta fiada si el cliente
--    ya abonó más de lo que quedaría debiendo.
-- Solo agrega; no cambia ventas, pagos ni cierres existentes.

-- 1) Fuera de la transacción: un valor nuevo de enum no se puede usar en la misma transacción.
alter type payment_method add value if not exists 'credit';

begin;

-- 2) Configuración del fiado
alter table organizations
  add column if not exists credit_enabled boolean  not null default false,
  add column if not exists credit_days    smallint not null default 30;
alter table organizations drop constraint if exists organizations_credit_days_check;
alter table organizations add constraint organizations_credit_days_check
  check (credit_days between 1 and 365);
grant update (credit_enabled, credit_days) on organizations to authenticated;

-- 3) Vencimiento de lo fiado
alter table sales add column if not exists credit_due date;
create index if not exists sales_customer_idx on sales(customer_id) where customer_id is not null;

-- 4) Abonos
create table if not exists customer_payments (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  customer_id     uuid not null references customers(id) on delete cascade,
  amount          numeric(12,2) not null,
  method          payment_method not null,
  account         text,
  note            text,
  created_by      uuid,
  created_at      timestamptz not null default now(),
  cancelled       boolean not null default false,
  cancelled_at    timestamptz,
  constraint customer_payments_amount_check  check (amount > 0),
  constraint customer_payments_method_check  check (method in ('cash', 'pos', 'transfer')),
  constraint customer_payments_account_check check (
    account is null or (method = 'transfer' and length(account) between 1 and 40)
  ),
  constraint customer_payments_note_check check (note is null or length(note) <= 200)
);
create index if not exists customer_payments_customer_idx on customer_payments(customer_id, created_at);
create index if not exists customer_payments_org_idx on customer_payments(organization_id, created_at);

alter table customer_payments enable row level security;
drop policy if exists customer_payments_owner_read on customer_payments;
create policy customer_payments_owner_read on customer_payments for select
  using (current_role_is_owner() and organization_id = current_org_id());
drop policy if exists customer_payments_superadmin_all on customer_payments;
create policy customer_payments_superadmin_all on customer_payments for all
  using (is_superadmin()) with check (is_superadmin());
revoke all on customer_payments from anon;
revoke insert, update, delete, truncate on customer_payments from authenticated;
grant select on customer_payments to authenticated;

-- Lo que debe un cliente de esta org: fiado en ventas no anuladas − abonos no anulados
create or replace function customer_balance(p_customer_id uuid)
returns numeric language sql stable security definer set search_path = public as $$
  select coalesce((
    select sum(sp.amount) from sale_payments sp join sales s on s.id = sp.sale_id
    where s.customer_id = p_customer_id and s.organization_id = current_org_id()
      and s.cancelled = false and sp.method = 'credit'
  ), 0) - coalesce((
    select sum(cp.amount) from customer_payments cp
    where cp.customer_id = p_customer_id and cp.organization_id = current_org_id() and cp.cancelled = false
  ), 0);
$$;
revoke execute on function customer_balance(uuid) from public, anon;
grant execute on function customer_balance(uuid) to authenticated;

create or replace function register_customer_payment(
  p_customer_id uuid,
  p_amount      numeric,
  p_method      text,
  p_account     text default null,
  p_note        text default null
)
returns numeric language plpgsql security definer set search_path = public as $$
declare
  v_org      uuid := current_org_id();
  v_amount   numeric(12,2) := round(coalesce(p_amount, 0), 2);
  v_balance  numeric(12,2);
  v_accounts text[];
  v_account  text := nullif(btrim(coalesce(p_account, '')), '');
begin
  if v_org is null or not current_role_is_owner() then raise exception 'Sin permiso para registrar abonos'; end if;
  if p_method is null or p_method not in ('cash', 'pos', 'transfer') then
    raise exception 'Elige efectivo, tarjeta o transferencia';
  end if;
  -- Un abono a la vez por cliente: el saldo que se revisa es el real
  perform 1 from customers where id = p_customer_id and organization_id = v_org for update;
  if not found then raise exception 'Cliente no encontrado'; end if;

  v_balance := customer_balance(p_customer_id);
  if v_amount <= 0 then raise exception 'Escribe un abono mayor que cero'; end if;
  if v_balance <= 0 then raise exception 'Este cliente no debe nada'; end if;
  if v_amount > v_balance then raise exception 'El abono es mayor que lo que debe (%)', v_balance; end if;

  select transfer_accounts into v_accounts from organizations where id = v_org;
  if p_method <> 'transfer' or cardinality(v_accounts) = 0 then
    v_account := null;
  elsif v_account is null or not (v_account = any(v_accounts)) then
    raise exception 'Elige a qué cuenta entró la transferencia';
  end if;

  insert into customer_payments (organization_id, customer_id, amount, method, account, note, created_by)
  values (v_org, p_customer_id, v_amount, p_method::payment_method, v_account,
          nullif(left(btrim(coalesce(p_note, '')), 200), ''), auth.uid());
  return v_balance - v_amount;
end;
$$;
revoke execute on function register_customer_payment(uuid, numeric, text, text, text) from public, anon;
grant execute on function register_customer_payment(uuid, numeric, text, text, text) to authenticated;

create or replace function cancel_customer_payment(p_payment_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_org uuid := current_org_id();
begin
  if v_org is null or not current_role_is_owner() then raise exception 'Sin permiso para anular abonos'; end if;
  update customer_payments set cancelled = true, cancelled_at = now()
  where id = p_payment_id and organization_id = v_org and cancelled = false;
  if not found then raise exception 'Abono no encontrado o ya fue anulado'; end if;
end;
$$;
revoke execute on function cancel_customer_payment(uuid) from public, anon;
grant execute on function cancel_customer_payment(uuid) to authenticated;

-- Fiado solo con cliente, con el fiado activado y desde Vender (no desde el restaurante)
create or replace function check_credit_payment()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_customer uuid;
  v_source   text;
  v_enabled  boolean;
begin
  if new.method <> 'credit' then return new; end if;
  select s.customer_id, s.source, o.credit_enabled into v_customer, v_source, v_enabled
  from sales s join organizations o on o.id = s.organization_id
  where s.id = new.sale_id;
  if not coalesce(v_enabled, false) then raise exception 'El fiado no está activado en Configuración → Cobros'; end if;
  if v_customer is null then raise exception 'Elige el cliente para fiar'; end if;
  if v_source <> 'pos' then raise exception 'El fiado solo se registra desde Vender'; end if;
  return new;
end;
$$;
revoke execute on function check_credit_payment() from public, anon, authenticated;
drop trigger if exists sale_payments_credit_check on sale_payments;
create trigger sale_payments_credit_check
  before insert or update on sale_payments
  for each row execute function check_credit_payment();

create or replace function check_credit_sale()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.payment_method = 'credit' and (new.source <> 'pos' or new.customer_id is null) then
    raise exception 'El fiado solo se registra desde Vender y con un cliente';
  end if;
  return new;
end;
$$;
drop trigger if exists sales_credit_check on sales;
create trigger sales_credit_check
  before insert or update of payment_method, customer_id on sales
  for each row execute function check_credit_sale();

-- 5) Gastos
create table if not exists expenses (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null default current_org_id() references organizations(id) on delete cascade,
  spent_on        date not null,
  category        text not null,
  description     text,
  amount          numeric(12,2) not null,
  paid_from_cash  boolean not null default false,
  created_by      uuid default auth.uid(),
  created_at      timestamptz not null default now(),
  constraint expenses_amount_check check (amount > 0 and amount <= 99999999),
  constraint expenses_category_check check (category in (
    'alquiler', 'servicios', 'internet', 'sueldos', 'publicidad', 'transporte',
    'mantenimiento', 'impuestos', 'insumos', 'otros'
  )),
  constraint expenses_description_check check (description is null or length(description) <= 120)
);
create index if not exists expenses_org_day_idx on expenses(organization_id, spent_on desc);

alter table expenses enable row level security;
drop policy if exists expenses_owner_all on expenses;
create policy expenses_owner_all on expenses for all
  using (current_role_is_owner() and organization_id = current_org_id())
  with check (current_role_is_owner() and organization_id = current_org_id());
drop policy if exists expenses_superadmin_all on expenses;
create policy expenses_superadmin_all on expenses for all
  using (is_superadmin()) with check (is_superadmin());
revoke all on expenses from anon;
grant select, insert, update, delete on expenses to authenticated;

-- 6) Cierre de caja con dólares, abonos, gastos y fiado del día
alter table cash_closures
  add column if not exists counted_nio     numeric(12,2),
  add column if not exists counted_usd     numeric(12,2) not null default 0,
  add column if not exists exchange_rate   numeric(10,4),
  add column if not exists cash_abonos     numeric(12,2) not null default 0,
  add column if not exists cash_expenses   numeric(12,2) not null default 0,
  add column if not exists expected_credit numeric(12,2) not null default 0;

-- 7) Ventas con fiado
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
  v_days       smallint;
  v_tz         text;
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
      update sales set credit_due = (now() at time zone coalesce(v_tz, 'America/Managua'))::date + v_days
      where id = v_sale_id;
    end if;
  end if;

  return v_sale_id;
end;
$$;

create or replace function cancel_sale(p_sale_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_org      uuid := current_org_id();
  v_source   text;
  v_customer uuid;
  v_item     record;
begin
  if v_org is null or not current_role_is_owner() then raise exception 'Sin permiso para anular ventas'; end if;

  select source, customer_id into v_source, v_customer from sales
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

  -- Una venta fiada no se anula si el cliente ya abonó más de lo que quedaría debiendo
  if v_customer is not null and customer_balance(v_customer) < 0 then
    raise exception 'Este cliente ya abonó a esta venta: anula primero sus abonos en Créditos';
  end if;
end;
$$;

commit;
