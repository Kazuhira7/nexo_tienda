-- Aplicada el 2 de diciembre de 2026 con permiso del dueño (Supabase MCP).
-- ============================================================
-- 028_catalogo_publico.sql — Catálogo público de tiendas y colectivos
-- La misma página pública /m/<slug> que usa la carta del restaurante,
-- ahora para los verticales 'retail' y 'colectivo': artículos con foto,
-- precio, descripción y si hay existencia.
--
-- Reglas (las mismas de public_menu, 024):
--   * Devuelve null salvo que el negocio exista, sea retail o colectivo,
--     haya publicado su página (organizations.menu_public) y su cuenta
--     esté abierta (billing_status(o).is_open).
--   * security definer: anon no lee tablas; solo esta función, y solo
--     columnas públicas. Nunca costo, existencias, cuotas ni comisiones
--     (cost, stock_quantity, low_stock_threshold, space_fee,
--     commission_rate, fee_day, contactos de la marca).
--   * Solo artículos activos. Si el artículo es de una marca, la marca
--     también debe estar activa (una marca que salió del colectivo no
--     se anuncia).
--   * Idempotente: create or replace + grant.
-- ============================================================

begin;

create or replace function public_catalog(p_slug text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  o       organizations;
  v_open  boolean;
begin
  select * into o from organizations
   where slug = p_slug and menu_public and vertical in ('retail', 'colectivo');
  if not found then return null; end if;

  select b.is_open into v_open from billing_status(o) b;
  if not coalesce(v_open, false) then return null; end if;

  return jsonb_build_object(
    'name',          o.name,
    'slogan',        o.slogan,
    'logo_url',      o.logo_url,
    'brand_color',   o.brand_color,
    'currency',      o.currency,
    'exchange_rate', o.exchange_rate,
    'address',       o.ticket_address,
    'phone',         o.ticket_phone,
    'social',        o.ticket_social,
    'vertical',      o.vertical,
    'brands', coalesce((
      select jsonb_agg(jsonb_build_object('id', b.id, 'name', b.name) order by b.name, b.id)
      from brands b
      where b.organization_id = o.id and b.active
        and exists (select 1 from products p
                     where p.organization_id = o.id and p.brand_id = b.id and p.active)
    ), '[]'::jsonb),
    'products', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id',          p.id,
               'code',        p.code,
               'name',        p.name,
               'description', p.description,
               'price',       p.price,
               'image_url',   p.image_url,
               'brand_id',    p.brand_id,
               'available',   p.stock_quantity > 0)
             order by b.name nulls last, p.name, p.id)
      from products p
      left join brands b on b.id = p.brand_id and b.organization_id = o.id
      where p.organization_id = o.id and p.active
        and (p.brand_id is null or b.active)
    ), '[]'::jsonb)
  );
end;
$$;

revoke all on function public_catalog(text) from public;
grant execute on function public_catalog(text) to anon, authenticated;

commit;
