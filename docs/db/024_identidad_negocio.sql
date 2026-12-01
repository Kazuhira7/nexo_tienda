-- ============================================================
-- 024_identidad_negocio.sql — Fase 1 "Identidad del negocio"
-- 1) Identidad: logo, eslogan y color del negocio.
-- 2) Ticket personalizable: logo, encabezado, redes, propina sugerida,
--    QR de la carta y ancho de papel (58 / 80 mm).
-- 3) Carta pública: menu_public + RPC public_menu(slug, mesa) para anon.
-- 4) Storage: bucket público org-assets (logos y fotos). Solo la dueña
--    escribe, y solo dentro de la carpeta de su organización.
-- ============================================================

begin;

alter table organizations
  add column if not exists logo_url           text check (logo_url is null or length(logo_url) <= 500),
  add column if not exists slogan             text check (slogan is null or length(slogan) <= 80),
  add column if not exists brand_color        text check (brand_color is null or brand_color ~ '^#[0-9A-Fa-f]{6}$'),
  add column if not exists menu_public        boolean not null default false,
  add column if not exists ticket_show_logo   boolean not null default true,
  add column if not exists ticket_paper       smallint not null default 80 check (ticket_paper in (58, 80)),
  add column if not exists ticket_header      text check (ticket_header is null or length(ticket_header) <= 120),
  add column if not exists ticket_social      text check (ticket_social is null or length(ticket_social) <= 60),
  add column if not exists ticket_tip_percent numeric(4,1) check (ticket_tip_percent is null or (ticket_tip_percent > 0 and ticket_tip_percent <= 30)),
  add column if not exists ticket_show_qr     boolean not null default false;

-- Owner-editable configuration columns (policy orgs_owner_update limits rows to the owner's org).
grant update (
  logo_url, slogan, brand_color, menu_public,
  ticket_show_logo, ticket_paper, ticket_header, ticket_social, ticket_tip_percent, ticket_show_qr
) on organizations to authenticated;

-- ---------- Storage: logos y fotos ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('org-assets', 'org-assets', true, 2097152, array['image/webp', 'image/png', 'image/jpeg'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Path convention: <organization_id>/<folder>/<file>. Public read goes through the public URL.
drop policy if exists org_assets_owner_select on storage.objects;
drop policy if exists org_assets_owner_insert on storage.objects;
drop policy if exists org_assets_owner_update on storage.objects;
drop policy if exists org_assets_owner_delete on storage.objects;

create policy org_assets_owner_select on storage.objects for select to authenticated
  using (bucket_id = 'org-assets' and (storage.foldername(name))[1] = current_org_id()::text and current_role_is_owner());
create policy org_assets_owner_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'org-assets' and (storage.foldername(name))[1] = current_org_id()::text and current_role_is_owner());
create policy org_assets_owner_update on storage.objects for update to authenticated
  using (bucket_id = 'org-assets' and (storage.foldername(name))[1] = current_org_id()::text and current_role_is_owner())
  with check (bucket_id = 'org-assets' and (storage.foldername(name))[1] = current_org_id()::text and current_role_is_owner());
create policy org_assets_owner_delete on storage.objects for delete to authenticated
  using (bucket_id = 'org-assets' and (storage.foldername(name))[1] = current_org_id()::text and current_role_is_owner());

-- ---------- Carta pública ----------
-- Returns null unless the business published its menu and its account is open.
-- p_table (optional) resolves the table name for the "Estás en Mesa 3" banner.
create or replace function public_menu(p_slug text, p_table uuid default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  o       organizations;
  v_open  boolean;
  v_table text;
begin
  select * into o from organizations where slug = p_slug and menu_public;
  if not found then return null; end if;

  select b.is_open into v_open from billing_status(o) b;
  if not coalesce(v_open, false) then return null; end if;

  if p_table is not null then
    select name into v_table from dining_tables
     where id = p_table and organization_id = o.id and active;
  end if;

  return jsonb_build_object(
    'name',        o.name,
    'slogan',      o.slogan,
    'logo_url',    o.logo_url,
    'brand_color', o.brand_color,
    'currency',    o.currency,
    'exchange_rate', o.exchange_rate,
    'address',     o.ticket_address,
    'phone',       o.ticket_phone,
    'social',      o.ticket_social,
    'table',       v_table,
    'categories',  coalesce((
      select jsonb_agg(c.cat order by c.sort_order, c.name)
      from (
        select mc.sort_order, mc.name,
               jsonb_build_object('id', mc.id, 'name', mc.name, 'items', (
                 select coalesce(jsonb_agg(jsonb_build_object(
                          'id', mi.id, 'name', mi.name, 'description', mi.description,
                          'price', mi.price, 'image_url', mi.image_url, 'available', mi.available)
                        order by mi.sort_order, mi.name), '[]'::jsonb)
                 from menu_items mi
                 where mi.organization_id = o.id and mi.category_id = mc.id and mi.active
               )) as cat
        from menu_categories mc
        where mc.organization_id = o.id and mc.active
          and exists (select 1 from menu_items mi where mi.category_id = mc.id and mi.active)
        union all
        select 2147483647, 'Otros',
               jsonb_build_object('id', null, 'name', 'Otros', 'items', (
                 select jsonb_agg(jsonb_build_object(
                          'id', mi.id, 'name', mi.name, 'description', mi.description,
                          'price', mi.price, 'image_url', mi.image_url, 'available', mi.available)
                        order by mi.sort_order, mi.name)
                 from menu_items mi
                 left join menu_categories mc on mc.id = mi.category_id
                 where mi.organization_id = o.id and mi.active and (mi.category_id is null or not mc.active)
               ))
        where exists (
          select 1 from menu_items mi left join menu_categories mc on mc.id = mi.category_id
          where mi.organization_id = o.id and mi.active and (mi.category_id is null or not mc.active))
      ) c
    ), '[]'::jsonb)
  );
end;
$$;

revoke all on function public_menu(text, uuid) from public;
grant execute on function public_menu(text, uuid) to anon, authenticated;

commit;
