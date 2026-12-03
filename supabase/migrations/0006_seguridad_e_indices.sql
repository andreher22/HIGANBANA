-- 0006 · Recomendaciones del Security y Performance Advisor de Supabase (producción).

-- Seguridad: rls_auto_enable() la crea Supabase al activar "Enable RLS on new tables
-- automatically". Es SECURITY DEFINER y por defecto la podía ejecutar cualquiera
-- (anon y authenticated). Se quita ese permiso; el activador automático sigue igual.
-- Solo existe en proyectos con esa casilla (no en local), por eso se revisa primero.
do $$
begin
  if exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'rls_auto_enable'
  ) then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end
$$;

-- Rendimiento: índices para las llaves foráneas que no tenían uno.
-- (Las que ya están cubiertas por un unique con esa columna primero no se repiten.)
create index if not exists sesiones_usuario_idx on public.sesiones (usuario_id);
create index if not exists series_ejercicio_idx on public.series_registradas (ejercicio_id);
create index if not exists dolor_sesion_idx on public.dolor_reportado (sesion_id);
create index if not exists dolor_ejercicio_idx on public.dolor_reportado (ejercicio_id);
