-- StuffLoop · Ubicación de objetos (2026-12-01)
-- Correr en Supabase → SQL Editor.

-- 0) (Opcional) Ver las políticas actuales de la tabla. Si ya hay una de
--    UPDATE que use id_usuario_propietario, sáltate el paso 2.
select policyname, cmd, qual, with_check
from pg_policies
where schemaname = 'public' and tablename = 'objetos';

-- 1) Coordenadas del objeto (copia de la ubicación del dueño al publicar)
alter table public.objetos
  add column if not exists latitud double precision,
  add column if not exists longitud double precision;

-- 2) Cada dueño puede actualizar SUS objetos (se usa cuando cambia su
--    ubicación o su nombre desde "Mi perfil")
create policy "dueno actualiza sus objetos" on public.objetos
  for update
  using (auth.uid() = id_usuario_propietario)
  with check (auth.uid() = id_usuario_propietario);
