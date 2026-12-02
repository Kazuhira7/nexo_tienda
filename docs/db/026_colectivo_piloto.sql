-- ============================================================
-- 026_colectivo_piloto.sql — preparar el colectivo para el piloto real (dic 2026)
-- Aplicada el 2 de diciembre de 2026 con permiso del dueño (Supabase MCP).
-- ============================================================

-- 1. Las marcas solo leen sus productos; precio, stock y altas los maneja la dueña.
--    (products_brand_write / products_brand_insert venían de 001 y nunca se quitaron.)
drop policy if exists products_brand_write  on products;
drop policy if exists products_brand_insert on products;

-- 2. Una liquidación por marca y periodo. Sin esto, el upsert de "Liquidar"
--    fallaba siempre (0 liquidaciones guardadas en producción al 2 de diciembre).
create unique index if not exists settlements_brand_period_key
  on settlements (brand_id, period_start, period_end);

-- 3. La liquidación es un documento fijo: guarda con qué se calculó.
--    gross_sales = ventas del periodo · commission_amount = comisión (%)
--    space_fee_amount = cuota · net_payout = gross − comisión − cuota (lo que se le entrega)
alter table settlements
  add column if not exists commission_rate  numeric(5,2)  not null default 0,
  add column if not exists space_fee_amount numeric(12,2) not null default 0;
