-- ============================================================
-- 027_mensualidad_por_marca.sql — cada marca paga su mensualidad un día distinto (dic 2026)
-- Aplicada el 2 de diciembre de 2026 con permiso del dueño (Supabase MCP).
--
-- El colectivo del piloto liquida ventas por quincena, pero cobra la mensualidad de cada marca
-- una sola vez al mes: a unas el día 1 y a otras el día 15, según cuándo entraron.
--   fee_day = 15 → la mensualidad se descuenta en la liquidación del 1 al 15
--   fee_day = 1  → la mensualidad se descuenta en la liquidación del 16 al fin de mes
-- Con liquidación mensual, la mensualidad se descuenta siempre (fee_day no cambia nada).
-- ============================================================

alter table brands
  add column if not exists fee_day smallint not null default 1
  constraint brands_fee_day_check check (fee_day in (1, 15));
