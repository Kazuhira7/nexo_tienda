-- ============================================================
-- 025_legal.sql — Términos, privacidad y contrato de servicio
-- 1) Registro de aceptación de los Términos y la Política de Privacidad
--    (al crear el negocio) y del Contrato de servicio (la dueña, antes de pagar).
-- 2) accept_contract(version): lo acepta la dueña desde la app, aunque su
--    cuenta esté bloqueada (por eso no usa current_org_id()).
-- ============================================================

begin;

alter table organizations
  add column if not exists terms_accepted_at    timestamptz,
  add column if not exists terms_version        text check (terms_version is null or length(terms_version) <= 20),
  add column if not exists contract_accepted_at timestamptz,
  add column if not exists contract_version     text check (contract_version is null or length(contract_version) <= 20),
  add column if not exists contract_accepted_by uuid references auth.users(id) on delete set null;

create or replace function accept_contract(p_version text)
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare
  v_org uuid;
  v_now timestamptz := now();
begin
  if p_version is null or length(p_version) > 20 then
    raise exception 'Versión inválida';
  end if;
  select organization_id into v_org from profiles where id = auth.uid() and role = 'owner';
  if v_org is null then
    raise exception 'Solo la dueña del negocio puede aceptar el contrato';
  end if;
  update organizations
     set contract_accepted_at = v_now, contract_version = p_version, contract_accepted_by = auth.uid()
   where id = v_org;
  return v_now;
end;
$$;

revoke all on function accept_contract(text) from public, anon;
grant execute on function accept_contract(text) to authenticated;

commit;
