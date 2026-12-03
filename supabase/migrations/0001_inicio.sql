-- 0001 · Inicio: perfil, consentimientos y catálogo de ejercicios.
-- Fuente: Plan técnico fases 0 y 1. Cada tabla nace con RLS activado.
-- (select auth.uid()) entre paréntesis: forma recomendada por Supabase para que
-- la política se evalúe una vez por consulta y no una vez por fila.

-- Perfil básico (lo sensible va en tablas aparte, con consentimiento)
create table public.perfiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nombre text not null check (char_length(nombre) between 1 and 80),
  fecha_nacimiento date not null,
  sexo text check (sexo in ('mujer', 'hombre', 'prefiero_no_decir')),
  lugar text not null default 'casa' check (lugar in ('casa', 'gym', 'ambos')),
  creado_en timestamptz not null default now()
);

alter table public.perfiles enable row level security;

create policy "perfil propio: leer" on public.perfiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "perfil propio: crear" on public.perfiles
  for insert to authenticated with check ((select auth.uid()) = id);
create policy "perfil propio: actualizar" on public.perfiles
  for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- Historial de consentimientos: se agrega, nunca se edita ni se borra.
-- Retirar un consentimiento = nueva fila con aceptado = false.
create table public.consentimientos (
  id bigint generated always as identity primary key,
  usuario_id uuid not null references auth.users(id) on delete cascade,
  tipo text not null check (tipo in ('aviso_privacidad', 'datos_salud')),
  version_aviso text not null,
  aceptado boolean not null,
  creado_en timestamptz not null default now()
);

create index consentimientos_usuario_idx on public.consentimientos (usuario_id, tipo, creado_en desc);

alter table public.consentimientos enable row level security;

create policy "consentimiento propio: leer" on public.consentimientos
  for select to authenticated using ((select auth.uid()) = usuario_id);
create policy "consentimiento propio: registrar" on public.consentimientos
  for insert to authenticated with check ((select auth.uid()) = usuario_id);

-- Catálogo: todas las usuarias autenticadas leen; nadie escribe desde la app.
-- Se carga con supabase/seed.sql (clave secreta / migraciones).
create table public.ejercicios (
  id bigint generated always as identity primary key,
  nombre text not null,
  nombre_en text,
  familia text not null,
  nivel int not null check (nivel between 1 and 8),
  lugar text not null check (lugar in ('casa', 'gym', 'ambos')),
  equipo text[] not null default '{}',
  impacto int not null default 0 check (impacto between 0 and 3),
  zonas_que_carga text[] not null default '{}',
  contraindicaciones text[] not null default '{}',
  ficha jsonb not null,
  fuente text not null
);

alter table public.ejercicios enable row level security;

create policy "catálogo: lectura" on public.ejercicios
  for select to authenticated using (true);

-- Permisos explícitos: anon no toca estas tablas; authenticated solo lo que
-- permiten las políticas de arriba.
revoke all on public.perfiles, public.consentimientos, public.ejercicios from anon;
grant select, insert, update on public.perfiles to authenticated;
grant select, insert on public.consentimientos to authenticated;
grant select on public.ejercicios to authenticated;
