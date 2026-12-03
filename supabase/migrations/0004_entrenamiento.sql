-- 0004 · Sesiones entrenadas y series registradas (plan técnico fases 2 a 5, fase 4).
-- La tabla planes se creó en la 0003 junto con el motor.

create table public.sesiones (
  id bigint generated always as identity primary key,
  usuario_id uuid not null references auth.users(id) on delete cascade,
  plan_id bigint not null references public.planes(id) on delete cascade,
  dia int not null check (dia between 1 and 7),
  fecha date not null,
  -- {"A"} ya cuenta como día completo
  bloques_hechos text[] not null default '{}'
    check (bloques_hechos <@ array['A', 'B', 'C', 'D']::text[]),
  terminada_en timestamptz,
  creado_en timestamptz not null default now(),
  unique (plan_id, dia)
);

create table public.series_registradas (
  id bigint generated always as identity primary key,
  sesion_id bigint not null references public.sesiones(id) on delete cascade,
  usuario_id uuid not null references auth.users(id) on delete cascade,
  ejercicio_id bigint not null references public.ejercicios(id),
  numero int not null check (numero between 1 and 10),
  reps int not null check (reps between 0 and 100),
  rir int check (rir between 0 and 4),
  creado_en timestamptz not null default now(),
  unique (sesion_id, ejercicio_id, numero)
);

create index series_usuario_ejercicio_idx on public.series_registradas (usuario_id, ejercicio_id, creado_en desc);

alter table public.sesiones enable row level security;
alter table public.series_registradas enable row level security;

-- RLS igual que en la 0002: cada usuaria solo lo suyo
create policy "sesiones propias" on public.sesiones
  for all to authenticated
  using ((select auth.uid()) = usuario_id)
  with check ((select auth.uid()) = usuario_id);

-- Además de ser suya, la serie debe pertenecer a una sesión suya
create policy "series propias" on public.series_registradas
  for all to authenticated
  using ((select auth.uid()) = usuario_id)
  with check (
    (select auth.uid()) = usuario_id
    and exists (
      select 1 from public.sesiones s
      where s.id = sesion_id and s.usuario_id = (select auth.uid())
    )
  );

revoke all on public.sesiones, public.series_registradas from anon;
grant select, insert, update, delete on public.sesiones, public.series_registradas to authenticated;
