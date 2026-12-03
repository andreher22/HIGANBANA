-- 0002 · Datos de salud y preferencias (plan técnico fases 2 a 5, fase 2).
-- Datos de salud: solo con consentimiento expreso; la API lo revisa antes de
-- guardar (prueba S5). Mismo patrón de RLS que la 0001: cada usuaria solo lo suyo.

create table public.perfil_seguridad (
  usuario_id uuid primary key references auth.users(id) on delete cascade,
  sintomas_con_esfuerzo boolean not null,
  embarazo_o_posparto boolean not null,
  condicion_cardiometabolica boolean not null,
  lesion_reciente boolean not null,
  cirugia_ultimo_anio boolean not null,
  actualizado_en timestamptz not null default now()
);

create table public.preferencias (
  usuario_id uuid primary key references auth.users(id) on delete cascade,
  objetivo text not null check (objetivo in ('empezar', 'fuerza', 'resistencia', 'bienestar')),
  dias_por_semana int not null check (dias_por_semana between 2 and 5),
  minutos int not null check (minutos in (15, 30, 45)),
  nivel int not null check (nivel between 1 and 3),
  etapa_saltos int not null default 0 check (etapa_saltos between 0 and 3),
  respira boolean not null default false,
  -- Equipo en casa además del piso y la pared: tapete, silla, escalón
  equipo text[] not null default '{}'
    check (equipo <@ array['tapete', 'silla', 'escalon']::text[]),
  actualizado_en timestamptz not null default now()
);

-- Check-in diario: sueño y ánimo para ajustar la sesión del día
create table public.checkins (
  id bigint generated always as identity primary key,
  usuario_id uuid not null references auth.users(id) on delete cascade,
  fecha date not null,
  horas_sueno numeric(3,1) check (horas_sueno between 0 and 14),
  animo int check (animo between 1 and 5),
  unique (usuario_id, fecha)
);

alter table public.perfil_seguridad enable row level security;
alter table public.preferencias enable row level security;
alter table public.checkins enable row level security;

-- Leer, crear y actualizar solo lo propio
create policy "seguridad propia" on public.perfil_seguridad
  for all to authenticated
  using ((select auth.uid()) = usuario_id)
  with check ((select auth.uid()) = usuario_id);

create policy "preferencias propias" on public.preferencias
  for all to authenticated
  using ((select auth.uid()) = usuario_id)
  with check ((select auth.uid()) = usuario_id);

create policy "checkins propios" on public.checkins
  for all to authenticated
  using ((select auth.uid()) = usuario_id)
  with check ((select auth.uid()) = usuario_id);

revoke all on public.perfil_seguridad, public.preferencias, public.checkins from anon;
grant select, insert, update, delete on public.perfil_seguridad, public.preferencias, public.checkins
  to authenticated;
