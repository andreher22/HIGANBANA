-- 0003 · Catálogo completo y planes semanales (plan técnico fases 2 a 5, fase 3).
-- El catálogo se carga con supabase/seed.sql, generado desde
-- packages/shared/src/catalogo/ejercicios.json (pnpm seed:generar).

alter table public.ejercicios
  add column codigo text unique,
  add column patron text,
  add column bloque text check (bloque in ('A', 'B', 'C', 'calentamiento')),
  add column musculos text[] not null default '{}',
  add column dosis jsonb,
  -- "borrador": contenido con propuestas por validar; "validada": revisada por Andrea
  add column estado text not null default 'borrador' check (estado in ('borrador', 'validada'));

-- Plan semanal generado por el motor (SemanaPlan validado con Zod)
create table public.planes (
  id bigint generated always as identity primary key,
  usuario_id uuid not null references auth.users(id) on delete cascade,
  semana text not null check (semana ~ '^\d{4}-W\d{2}$'), -- "2027-W06"
  version_reglas text not null,
  plan jsonb not null,
  creado_en timestamptz not null default now(),
  unique (usuario_id, semana)
);

alter table public.planes enable row level security;

create policy "planes propios" on public.planes
  for all to authenticated
  using ((select auth.uid()) = usuario_id)
  with check ((select auth.uid()) = usuario_id);

revoke all on public.planes from anon;
grant select, insert, update, delete on public.planes to authenticated;
