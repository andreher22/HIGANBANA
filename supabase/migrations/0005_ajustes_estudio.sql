-- 0005 · Ajustes del estudio de entrenamiento: zonas con dolor, más equipo en casa
-- y reportes de dolor durante un ejercicio (D5).

-- Equipo en casa (estudio, sección 7): se agregan banda, mancuernas y cuerda
alter table public.preferencias drop constraint preferencias_equipo_check;
alter table public.preferencias add constraint preferencias_equipo_check
  check (equipo <@ array['tapete', 'silla', 'escalon', 'banda', 'mancuernas', 'cuerda']::text[]);

-- Zonas con dolor actual: dato de salud, va con las respuestas de seguridad
alter table public.perfil_seguridad
  add column zonas_dolor text[] not null default '{}'
    check (zonas_dolor <@ array['rodilla', 'espalda_baja', 'hombro', 'muneca', 'tobillo']::text[]);

-- D5: dolor durante un ejercicio. Se ofrece una alternativa y se registra.
create table public.dolor_reportado (
  id bigint generated always as identity primary key,
  usuario_id uuid not null references auth.users(id) on delete cascade,
  sesion_id bigint not null references public.sesiones(id) on delete cascade,
  ejercicio_id bigint not null references public.ejercicios(id),
  accion text not null check (accion in ('version_facil', 'saltar')),
  creado_en timestamptz not null default now()
);

create index dolor_usuario_idx on public.dolor_reportado (usuario_id, creado_en desc);

alter table public.dolor_reportado enable row level security;

-- Cada usuaria solo lo suyo, y solo en sesiones propias
create policy "dolor propio" on public.dolor_reportado
  for all to authenticated
  using ((select auth.uid()) = usuario_id)
  with check (
    (select auth.uid()) = usuario_id
    and exists (
      select 1 from public.sesiones s
      where s.id = sesion_id and s.usuario_id = (select auth.uid())
    )
  );

revoke all on public.dolor_reportado from anon;
grant select, insert, delete on public.dolor_reportado to authenticated;
