import type { Ejercicio } from "../ejercicio";

const texto = (v: string) => `'${v.replace(/'/g, "''")}'`;
const arreglo = (v: readonly string[]) =>
  v.length ? `array[${v.map(texto).join(", ")}]::text[]` : "'{}'::text[]";
const json = (v: unknown) => `${texto(JSON.stringify(v))}::jsonb`;

/** Genera supabase/seed.sql desde el catálogo (una sola fuente: el JSON validado). */
export function generarSeedSql(catalogo: readonly Ejercicio[]): string {
  const filas = catalogo.map((e) =>
    [
      e.id,
      texto(e.codigo),
      texto(e.nombre),
      texto(e.nombreEn),
      texto(e.familia),
      texto(e.patron),
      e.nivel,
      texto(e.lugar),
      arreglo(e.equipo),
      texto(e.bloque),
      arreglo(e.musculos),
      e.impacto,
      arreglo(e.zonasQueCarga),
      arreglo(e.contraindicaciones),
      json(e.dosis),
      json(e.ficha),
      texto(e.fuente),
      texto(e.estado),
    ].join(", "),
  );
  return [
    "-- ARCHIVO GENERADO: no lo edites a mano.",
    "-- Fuente: packages/shared/src/catalogo/ejercicios.json · Regenerar: pnpm seed:generar",
    "insert into public.ejercicios (id, codigo, nombre, nombre_en, familia, patron, nivel, lugar,",
    "  equipo, bloque, musculos, impacto, zonas_que_carga, contraindicaciones, dosis, ficha, fuente, estado)",
    "overriding system value values",
    filas.map((f) => `  (${f})`).join(",\n"),
    "on conflict (id) do update set",
    "  codigo = excluded.codigo, nombre = excluded.nombre, nombre_en = excluded.nombre_en,",
    "  familia = excluded.familia, patron = excluded.patron, nivel = excluded.nivel,",
    "  lugar = excluded.lugar, equipo = excluded.equipo, bloque = excluded.bloque,",
    "  musculos = excluded.musculos, impacto = excluded.impacto,",
    "  zonas_que_carga = excluded.zonas_que_carga, contraindicaciones = excluded.contraindicaciones,",
    "  dosis = excluded.dosis, ficha = excluded.ficha, fuente = excluded.fuente, estado = excluded.estado;",
    "",
    "-- Que los siguientes ids generados no choquen con los del catálogo",
    "select setval(pg_get_serial_sequence('public.ejercicios', 'id'), (select max(id) from public.ejercicios));",
    "",
  ].join("\n");
}
