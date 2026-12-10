-- 033_marcas_entregas_envios.sql — pedidos del colectivo piloto (Nazely), genéricos y opcionales.
-- Aplicada el 10 de diciembre de 2026 con permiso del dueño (Supabase MCP), en dos pasos:
-- primero el ALTER TYPE (fuera de la transacción) y luego el resto.
--
-- 1) Qué ventas ve cada marca (organizations.brand_sales_visibility):
--    'daily' (como antes) o 'settlement': la marca solo ve las ventas de los periodos que la tienda
--    ya liquidó. Lo revisa la base: brand_sales(), la lectura directa de sale_items y las salidas
--    por venta del kardex usan brand_sees_sale_at().
-- 2) Entregas de mercadería (brand_deliveries + brand_delivery_items): la marca, o la tienda en su
--    nombre, anota productos nuevos o más piezas de los que ya tiene. Nada toca el inventario hasta
--    que la tienda revisa, corrige (código, nombre, precio, cantidad) y confirma. Lo que mandó la
--    marca queda guardado en orig_* para que vea qué se corrigió. También se puede devolver con nota.
-- 3) Envíos: sales.shipping lo paga el cliente junto con la venta; entra al cobro y a la caja,
--    no a las ventas de la marca ni a la comisión. Lo que la tienda paga al transportista es un gasto
--    de categoría 'envios'; si fue un mandado que la marca no pagó, queda como cargo a la marca
--    (brand_payments 'shipping_charge') en su estado de cuenta.
-- Solo agrega; lo existente sigue igual (visibilidad 'daily' y envío 0 por omisión).

-- Fuera de la transacción: un valor nuevo de enum no se puede usar en la misma transacción.
alter type brand_payment_type add value if not exists 'shipping_charge';

begin;

-- 1) Visibilidad de ventas para las marcas ---------------------------------------------------
alter table organizations
  add column if not exists brand_sales_visibility text not null default 'daily';
alter table organizations drop constraint if exists organizations_brand_sales_visibility_check;
alter table organizations add constraint organizations_brand_sales_visibility_check
  check (brand_sales_visibility in ('daily', 'settlement'));

-- ¿La marca del usuario puede ver una venta hecha en ese momento?
create or replace function brand_sees_sale_at(p_at timestamptz)
returns boolean language sql stable security definer set search_path = public as $$
  select case
    when current_brand_id() is null then false
    when coalesce((select brand_sales_visibility from organizations where id = current_org_id()), 'daily') = 'daily' then true
    else exists (
      select 1 from settlements st
      where st.brand_id = current_brand_id()
        and st.organization_id = current_org_id()
        and (p_at at time zone coalesce((select timezone from organizations where id = current_org_id()), 'America/Managua'))::date
            between st.period_start and st.period_end
    )
  end;
$$;
revoke execute on function brand_sees_sale_at(timestamptz) from public, anon;
grant execute on function brand_sees_sale_at(timestamptz) to authenticated;

create or replace function brand_sees_sale(p_sale_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select brand_sees_sale_at(s.created_at) from sales s where s.id = p_sale_id), false);
$$;
revoke execute on function brand_sees_sale(uuid) from public, anon;
grant execute on function brand_sees_sale(uuid) to authenticated;

create or replace function brand_sales(p_from timestamptz default null, p_to timestamptz default null)
returns table (
  sale_item_id   uuid,
  sale_number    int,
  created_at     timestamptz,
  payment_method payment_method,
  product_code   text,
  product_name   text,
  quantity       int,
  unit_price     numeric,
  discount       numeric,
  line_total     numeric
)
language sql stable security definer set search_path = public as $$
  select si.id, s.sale_number, s.created_at, s.payment_method,
         p.code, p.name, si.quantity, si.unit_price, si.discount, si.line_total
  from sale_items si
  join sales s on s.id = si.sale_id
  left join products p on p.id = si.product_id
  where current_brand_id() is not null
    and si.brand_id = current_brand_id()
    and si.organization_id = current_org_id()
    and not s.cancelled
    and (p_from is null or s.created_at >= p_from)
    and (p_to   is null or s.created_at <  p_to)
    and brand_sees_sale_at(s.created_at)
  order by s.created_at desc;
$$;
revoke execute on function brand_sales(timestamptz, timestamptz) from public, anon;
grant  execute on function brand_sales(timestamptz, timestamptz) to authenticated;

drop policy if exists sale_items_brand_read on sale_items;
create policy sale_items_brand_read on sale_items for select
  using (brand_id = current_brand_id() and organization_id = current_org_id() and brand_sees_sale(sale_id));

-- Las salidas por venta (y sus anulaciones) del periodo sin liquidar no se ven en el kardex
drop policy if exists inventory_movements_brand_read on inventory_movements;
create policy inventory_movements_brand_read on inventory_movements for select
  using (brand_id = current_brand_id() and organization_id = current_org_id()
         and (kind not in ('venta', 'anulacion') or brand_sees_sale_at(created_at)));

-- 2) Entregas de mercadería -----------------------------------------------------------------
create table if not exists brand_deliveries (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  brand_id        uuid not null references brands(id) on delete cascade,
  number          int  not null,
  status          text not null default 'pending',
  note            text,
  review_note     text,
  created_by      uuid default auth.uid(),
  created_by_store boolean not null default false,
  created_at      timestamptz not null default now(),
  reviewed_by     uuid,
  reviewed_at     timestamptz,
  constraint brand_deliveries_status_check check (status in ('pending', 'confirmed', 'returned', 'withdrawn')),
  constraint brand_deliveries_note_check check (note is null or length(note) <= 300),
  constraint brand_deliveries_review_note_check check (review_note is null or length(review_note) <= 300),
  constraint brand_deliveries_number_unique unique (organization_id, number)
);
create index if not exists brand_deliveries_brand_idx on brand_deliveries(brand_id, created_at desc);
create index if not exists brand_deliveries_org_status_idx on brand_deliveries(organization_id, status, created_at desc);

create table if not exists brand_delivery_items (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  delivery_id     uuid not null references brand_deliveries(id) on delete cascade,
  product_id      uuid references products(id) on delete set null,  -- null = producto nuevo
  code            text not null,
  name            text not null,
  price           numeric(12,2) not null,
  quantity        int not null,
  orig_code       text,
  orig_name       text,
  orig_price      numeric(12,2),
  orig_quantity   int,
  position        smallint not null default 0,
  added_in_review boolean not null default false,  -- la tienda la agregó al revisar
  removed         boolean not null default false,  -- la marca la mandó y la tienda no la recibió
  constraint brand_delivery_items_quantity_check check (quantity > 0 and quantity <= 100000),
  constraint brand_delivery_items_price_check check (price >= 0 and price <= 99999999),
  constraint brand_delivery_items_code_check check (length(btrim(code)) between 1 and 60),
  constraint brand_delivery_items_name_check check (length(btrim(name)) between 1 and 120)
);
create index if not exists brand_delivery_items_delivery_idx on brand_delivery_items(delivery_id, position);
create index if not exists brand_delivery_items_product_idx on brand_delivery_items(product_id);

alter table brand_deliveries enable row level security;
alter table brand_delivery_items enable row level security;

drop policy if exists brand_deliveries_owner_read on brand_deliveries;
create policy brand_deliveries_owner_read on brand_deliveries for select
  using (current_role_is_owner() and organization_id = current_org_id());
drop policy if exists brand_deliveries_brand_read on brand_deliveries;
create policy brand_deliveries_brand_read on brand_deliveries for select
  using (brand_id = current_brand_id() and organization_id = current_org_id());
drop policy if exists brand_deliveries_superadmin_all on brand_deliveries;
create policy brand_deliveries_superadmin_all on brand_deliveries for all
  using (is_superadmin()) with check (is_superadmin());

drop policy if exists brand_delivery_items_owner_read on brand_delivery_items;
create policy brand_delivery_items_owner_read on brand_delivery_items for select
  using (current_role_is_owner() and organization_id = current_org_id());
drop policy if exists brand_delivery_items_brand_read on brand_delivery_items;
create policy brand_delivery_items_brand_read on brand_delivery_items for select
  using (organization_id = current_org_id()
         and exists (select 1 from brand_deliveries d where d.id = delivery_id and d.brand_id = current_brand_id()));
drop policy if exists brand_delivery_items_superadmin_all on brand_delivery_items;
create policy brand_delivery_items_superadmin_all on brand_delivery_items for all
  using (is_superadmin()) with check (is_superadmin());

-- Solo se escriben con las funciones de abajo
revoke all on brand_deliveries, brand_delivery_items from anon;
revoke insert, update, delete, truncate on brand_deliveries, brand_delivery_items from authenticated;
grant select on brand_deliveries, brand_delivery_items to authenticated;

-- Revisa y guarda las líneas de una entrega pendiente.
-- p_items: [{id?, product_id?, code, name, price, quantity}]
-- Al anotar (p_review = false) reemplaza las líneas. Al revisar (p_review = true) la tienda corrige
-- cada línea por su id: lo que mandó la marca queda en orig_*, las líneas que agrega quedan
-- marcadas y las que quita se conservan como «quitada» para que la marca lo vea.
create or replace function save_delivery_items(p_delivery_id uuid, p_items jsonb, p_review boolean)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_org   uuid := current_org_id();
  v_brand uuid;
  v_item  jsonb;
  v_line  uuid;
  v_pid   uuid;
  v_code  text;
  v_name  text;
  v_price numeric(12,2);
  v_qty   int;
  v_pos   int := 0;
  v_kept  uuid[] := '{}';
  v_codes text[] := '{}';
begin
  select brand_id into v_brand from brand_deliveries where id = p_delivery_id and organization_id = v_org;
  if v_brand is null then raise exception 'Entrega no encontrada'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Agrega al menos un producto a la entrega';
  end if;
  if jsonb_array_length(p_items) > 200 then raise exception 'Divide la entrega: máximo 200 productos'; end if;

  if not p_review then
    delete from brand_delivery_items where delivery_id = p_delivery_id;
  end if;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_line  := case when p_review then nullif(v_item->>'id', '')::uuid end;
    v_pid   := nullif(v_item->>'product_id', '')::uuid;
    v_code  := btrim(coalesce(v_item->>'code', ''));
    v_name  := btrim(coalesce(v_item->>'name', ''));
    v_price := round((v_item->>'price')::numeric, 2);
    v_qty   := (v_item->>'quantity')::int;

    if v_pid is not null then
      perform 1 from products where id = v_pid and organization_id = v_org and brand_id = v_brand;
      if not found then raise exception 'Uno de los productos no es de esta marca'; end if;
    end if;
    if v_code = '' then raise exception 'Escribe el código de cada producto'; end if;
    if length(v_code) > 60 then raise exception 'El código % es muy largo', v_code; end if;
    if v_name = '' then raise exception 'Escribe el nombre del producto %', v_code; end if;
    if length(v_name) > 120 then raise exception 'El nombre de % es muy largo', v_code; end if;
    if v_price is null or v_price < 0 or v_price > 99999999 then raise exception 'Revisa el precio de %', v_name; end if;
    if v_qty is null or v_qty <= 0 or v_qty > 100000 then raise exception 'Revisa la cantidad de %', v_name; end if;
    if lower(v_code) = any(v_codes) then raise exception 'El código % está dos veces en la entrega', v_code; end if;
    v_codes := v_codes || lower(v_code);

    if v_line is not null then
      update brand_delivery_items
      set orig_code     = coalesce(orig_code, code),
          orig_name     = coalesce(orig_name, name),
          orig_price    = coalesce(orig_price, price),
          orig_quantity = coalesce(orig_quantity, quantity),
          product_id = v_pid, code = v_code, name = v_name, price = v_price, quantity = v_qty,
          position = v_pos, removed = false
      where id = v_line and delivery_id = p_delivery_id and not added_in_review;
      if not found then
        update brand_delivery_items
        set product_id = v_pid, code = v_code, name = v_name, price = v_price, quantity = v_qty, position = v_pos
        where id = v_line and delivery_id = p_delivery_id;
        if not found then raise exception 'Una línea de la entrega cambió. Recarga la página'; end if;
      end if;
    else
      insert into brand_delivery_items
        (organization_id, delivery_id, product_id, code, name, price, quantity, position, added_in_review)
      values (v_org, p_delivery_id, v_pid, v_code, v_name, v_price, v_qty, v_pos, p_review)
      returning id into v_line;
    end if;
    v_kept := v_kept || v_line;
    v_pos := v_pos + 1;
  end loop;

  if p_review then
    -- Lo que la marca mandó y la tienda no recibió queda como «quitada»; lo agregado y quitado se borra
    delete from brand_delivery_items
    where delivery_id = p_delivery_id and added_in_review and not (id = any(v_kept));
    update brand_delivery_items set removed = true, position = 1000 + position
    where delivery_id = p_delivery_id and not (id = any(v_kept));
  end if;
end;
$$;
revoke execute on function save_delivery_items(uuid, jsonb, boolean) from public, anon, authenticated;

-- La marca (o la tienda en su nombre) anota una entrega. Devuelve su id.
create or replace function submit_brand_delivery(p_brand_id uuid, p_note text, p_items jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_org   uuid := current_org_id();
  v_store boolean := current_role_is_owner();
  v_brand uuid;
  v_id    uuid;
  v_num   int;
  v_note  text := nullif(btrim(coalesce(p_note, '')), '');
begin
  if v_org is null then raise exception 'Sin permiso para anotar entregas'; end if;
  if v_store then
    select id into v_brand from brands where id = p_brand_id and organization_id = v_org;
    if v_brand is null then raise exception 'Elige la marca de la entrega'; end if;
  else
    v_brand := current_brand_id();
    if v_brand is null then raise exception 'Sin permiso para anotar entregas'; end if;
  end if;
  if v_note is not null and length(v_note) > 300 then raise exception 'La nota es muy larga (máximo 300 caracteres)'; end if;

  perform pg_advisory_xact_lock(hashtext('delivery' || v_org::text));
  select coalesce(max(number), 0) + 1 into v_num from brand_deliveries where organization_id = v_org;

  insert into brand_deliveries (organization_id, brand_id, number, note, created_by_store)
  values (v_org, v_brand, v_num, v_note, v_store)
  returning id into v_id;
  perform save_delivery_items(v_id, p_items, false);
  return v_id;
end;
$$;
revoke execute on function submit_brand_delivery(uuid, text, jsonb) from public, anon;
grant execute on function submit_brand_delivery(uuid, text, jsonb) to authenticated;

-- La marca corrige una entrega que sigue pendiente o que le devolvieron (vuelve a quedar pendiente)
create or replace function update_brand_delivery(p_delivery_id uuid, p_note text, p_items jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_org  uuid := current_org_id();
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
begin
  perform 1 from brand_deliveries
  where id = p_delivery_id and organization_id = v_org and status in ('pending', 'returned')
    and (current_role_is_owner() or brand_id = current_brand_id())
  for update;
  if not found then raise exception 'Esta entrega ya no se puede cambiar'; end if;
  if v_note is not null and length(v_note) > 300 then raise exception 'La nota es muy larga (máximo 300 caracteres)'; end if;
  update brand_deliveries set note = v_note, status = 'pending' where id = p_delivery_id;
  perform save_delivery_items(p_delivery_id, p_items, false);
end;
$$;
revoke execute on function update_brand_delivery(uuid, text, jsonb) from public, anon;
grant execute on function update_brand_delivery(uuid, text, jsonb) to authenticated;

-- La marca retira una entrega que aún no se confirmó
create or replace function withdraw_brand_delivery(p_delivery_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update brand_deliveries set status = 'withdrawn'
  where id = p_delivery_id and organization_id = current_org_id() and status in ('pending', 'returned')
    and (current_role_is_owner() or brand_id = current_brand_id());
  if not found then raise exception 'Esta entrega ya no se puede retirar'; end if;
end;
$$;
revoke execute on function withdraw_brand_delivery(uuid) from public, anon;
grant execute on function withdraw_brand_delivery(uuid) to authenticated;

-- La tienda devuelve la entrega a la marca con lo que debe corregir
create or replace function return_brand_delivery(p_delivery_id uuid, p_note text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
begin
  if not current_role_is_owner() then raise exception 'Sin permiso para revisar entregas'; end if;
  if v_note is null then raise exception 'Escribe qué debe corregir la marca'; end if;
  if length(v_note) > 300 then raise exception 'La nota es muy larga (máximo 300 caracteres)'; end if;
  update brand_deliveries
  set status = 'returned', review_note = v_note, reviewed_by = auth.uid(), reviewed_at = now()
  where id = p_delivery_id and organization_id = current_org_id() and status = 'pending';
  if not found then raise exception 'Esta entrega ya fue revisada'; end if;
end;
$$;
revoke execute on function return_brand_delivery(uuid, text) from public, anon;
grant execute on function return_brand_delivery(uuid, text) to authenticated;

-- La tienda confirma lo que recibió (con sus correcciones): crea los productos nuevos y suma
-- las piezas al inventario, con su entrada en el kardex. Todo o nada.
create or replace function confirm_brand_delivery(p_delivery_id uuid, p_items jsonb, p_note text default null)
returns int language plpgsql security definer set search_path = public as $$
declare
  v_org   uuid := current_org_id();
  v_del   record;
  v_it    record;
  v_pid   uuid;
  v_other uuid;
  v_note  text := nullif(btrim(coalesce(p_note, '')), '');
  v_count int := 0;
begin
  if v_org is null or not current_role_is_owner() then raise exception 'Sin permiso para revisar entregas'; end if;
  select * into v_del from brand_deliveries
  where id = p_delivery_id and organization_id = v_org
  for update;
  if not found or v_del.status <> 'pending' then raise exception 'Esta entrega ya fue revisada'; end if;
  if v_note is not null and length(v_note) > 300 then raise exception 'La nota es muy larga (máximo 300 caracteres)'; end if;

  -- Guarda lo que la tienda verificó; lo que mandó la marca queda en orig_*
  perform save_delivery_items(p_delivery_id, p_items, true);

  for v_it in select * from brand_delivery_items where delivery_id = p_delivery_id and not removed order by position loop
    -- El código no puede ser de otro producto del negocio
    select id into v_other from products
    where organization_id = v_org and lower(code) = lower(v_it.code)
      and (v_it.product_id is null or id <> v_it.product_id)
    limit 1;
    if v_other is not null then
      raise exception 'El código % ya lo usa otro producto. Corrígelo antes de confirmar', v_it.code;
    end if;

    if v_it.product_id is null then
      insert into products (organization_id, brand_id, code, name, price, stock_quantity, active, move_kind, move_note)
      values (v_org, v_del.brand_id, v_it.code, v_it.name, v_it.price, v_it.quantity, true,
              'entrada', 'Entrega #' || v_del.number)
      returning id into v_pid;
      update brand_delivery_items set product_id = v_pid where id = v_it.id;
    else
      update products
      set code = v_it.code, name = v_it.name, price = v_it.price, active = true,
          stock_quantity = stock_quantity + v_it.quantity, updated_at = now(),
          move_kind = 'entrada', move_note = 'Entrega #' || v_del.number
      where id = v_it.product_id and organization_id = v_org and brand_id = v_del.brand_id;
      if not found then raise exception 'El producto % ya no es de esta marca', v_it.name; end if;
    end if;
    v_count := v_count + 1;
  end loop;

  update brand_deliveries
  set status = 'confirmed', review_note = v_note, reviewed_by = auth.uid(), reviewed_at = now()
  where id = p_delivery_id;
  return v_count;
end;
$$;
revoke execute on function confirm_brand_delivery(uuid, jsonb, text) from public, anon;
grant execute on function confirm_brand_delivery(uuid, jsonb, text) to authenticated;

-- 3) Envíos -------------------------------------------------------------------------------
alter table sales add column if not exists shipping numeric(12,2) not null default 0;
alter table sales drop constraint if exists sales_shipping_check;
alter table sales add constraint sales_shipping_check check (shipping >= 0 and shipping <= 99999999);

alter table expenses add column if not exists brand_id uuid references brands(id) on delete set null;
alter table expenses add column if not exists brand_payment_id uuid references brand_payments(id) on delete set null;
create index if not exists expenses_brand_idx on expenses(brand_id) where brand_id is not null;
alter table expenses drop constraint if exists expenses_category_check;
alter table expenses add constraint expenses_category_check check (category in (
  'alquiler', 'servicios', 'internet', 'sueldos', 'publicidad', 'transporte',
  'mantenimiento', 'impuestos', 'insumos', 'envios', 'otros'
));
-- Solo un envío puede quedar a cuenta de una marca
alter table expenses drop constraint if exists expenses_brand_check;
alter table expenses add constraint expenses_brand_check check (brand_id is null or category = 'envios');

-- Pago al transportista o al mandadero. Si la marca no le dio el dinero a la tienda,
-- queda además como cargo en el estado de cuenta de la marca. Todo o nada.
create or replace function register_shipping_payment(
  p_amount         numeric,
  p_spent_on       date,
  p_paid_from_cash boolean,
  p_description    text,
  p_brand_id       uuid default null
)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_org    uuid := current_org_id();
  v_amount numeric(12,2) := round(p_amount, 2);
  v_desc   text := nullif(btrim(coalesce(p_description, '')), '');
  v_bp     uuid;
  v_id     uuid;
begin
  if v_org is null or not current_role_is_owner() then raise exception 'Sin permiso para registrar envíos'; end if;
  if v_amount is null or v_amount <= 0 or v_amount > 99999999 then raise exception 'Escribe cuánto pagaste por el envío'; end if;
  if p_spent_on is null then raise exception 'Elige la fecha del envío'; end if;
  if v_desc is not null and length(v_desc) > 120 then raise exception 'La descripción es muy larga (máximo 120 caracteres)'; end if;
  if p_brand_id is not null then
    perform 1 from brands where id = p_brand_id and organization_id = v_org;
    if not found then raise exception 'Marca no encontrada'; end if;
    insert into brand_payments (organization_id, brand_id, type, amount, method, occurred_on, notes)
    values (v_org, p_brand_id, 'shipping_charge', v_amount, null, p_spent_on,
            left('Envío que pagó la tienda' || coalesce(': ' || v_desc, ''), 200))
    returning id into v_bp;
  end if;
  insert into expenses (organization_id, spent_on, category, description, amount, paid_from_cash, brand_id, brand_payment_id)
  values (v_org, p_spent_on, 'envios', v_desc, v_amount, coalesce(p_paid_from_cash, false), p_brand_id, v_bp)
  returning id into v_id;
  return v_id;
end;
$$;
revoke execute on function register_shipping_payment(numeric, date, boolean, text, uuid) from public, anon;
grant execute on function register_shipping_payment(numeric, date, boolean, text, uuid) to authenticated;

-- Borrar un envío a cuenta de la marca quita también su cargo
create or replace function expenses_drop_brand_charge()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.brand_payment_id is not null then
    delete from brand_payments where id = old.brand_payment_id and organization_id = old.organization_id;
  end if;
  return old;
end;
$$;
revoke execute on function expenses_drop_brand_charge() from public, anon, authenticated;
drop trigger if exists expenses_drop_brand_charge on expenses;
create trigger expenses_drop_brand_charge after delete on expenses
  for each row execute function expenses_drop_brand_charge();

-- Ventas con envío
drop function if exists register_sale(uuid, payment_method, uuid, jsonb, uuid, jsonb);
create or replace function register_sale(
  p_customer_id     uuid,
  p_payment_method  payment_method,
  p_sold_by         uuid,               -- ignorado: el vendedor es auth.uid()
  p_items           jsonb,
  p_organization_id uuid default null,  -- ignorado: la org es current_org_id()
  p_payments        jsonb default null, -- [{method, amount, account}]; null = todo con p_payment_method
  p_shipping        numeric default 0   -- envío que paga el cliente: entra al cobro, no a la venta de la marca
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

  -- El envío se cobra junto con la venta, pero no es de ninguna marca ni paga comisión
  v_total := v_subtotal - v_discount + v_ship;
  update sales set subtotal = v_subtotal, discount_total = v_discount, shipping = v_ship, total = v_total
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

revoke execute on function register_sale(uuid, payment_method, uuid, jsonb, uuid, jsonb, numeric) from public, anon;
grant execute on function register_sale(uuid, payment_method, uuid, jsonb, uuid, jsonb, numeric) to authenticated;

commit;
