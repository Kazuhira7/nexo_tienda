-- ============================================================
-- 029_mensualidad_aparte.sql — cómo paga cada marca su mensualidad (dic 2026)
-- Aplicada el 2 de diciembre de 2026 con permiso del dueño (Supabase MCP).
--
-- Algunas marcas del colectivo prefieren depositar o transferir su mensualidad
-- en lugar de que se la descuenten de sus ventas.
--   fee_mode = 'discount' → se descuenta de sus ventas al liquidar (como hasta hoy)
--   fee_mode = 'separate' → no se descuenta: al liquidar se le entrega lo vendido
--                            y la mensualidad queda cargada como pendiente hasta
--                            que la dueña registre "Mensualidad recibida".
-- ============================================================

alter table brands
  add column if not exists fee_mode text not null default 'discount'
  constraint brands_fee_mode_check check (fee_mode in ('discount', 'separate'));
