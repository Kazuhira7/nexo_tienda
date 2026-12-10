-- 034_permiso_visibilidad_marcas.sql — la tienda puede guardar «Qué ventas ve cada marca».
-- organizations solo deja actualizar columnas con permiso explícito; 033 agregó
-- brand_sales_visibility sin ese permiso y Configuración no podía guardarla.
-- Aplicada el 10 de diciembre de 2026 con permiso del dueño (Supabase MCP).
grant update (brand_sales_visibility) on public.organizations to authenticated;
