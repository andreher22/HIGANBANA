import { CatalogoSchema, type Ejercicio } from "@higanbana/shared";
import type { SupabaseClient } from "@supabase/supabase-js";

let cache: { datos: Ejercicio[]; hasta: number } | null = null;
const DURACION_CACHE_MS = 5 * 60 * 1000;

/** Lee el catálogo de la tabla `ejercicios` y lo valida con el mismo esquema Zod del JSON. */
export async function leerCatalogo(db: SupabaseClient): Promise<Ejercicio[]> {
  if (cache && cache.hasta > Date.now()) return cache.datos;
  const { data, error } = await db
    .from("ejercicios")
    .select(
      "id, codigo, nombre, nombre_en, familia, patron, nivel, lugar, equipo, bloque, musculos, impacto, zonas_que_carga, contraindicaciones, dosis, ficha, fuente, estado",
    )
    .order("id");
  if (error) throw error;
  const datos = CatalogoSchema.parse(
    (data ?? []).map((f) => ({
      id: Number(f.id),
      codigo: f.codigo,
      nombre: f.nombre,
      nombreEn: f.nombre_en,
      familia: f.familia,
      patron: f.patron,
      nivel: f.nivel,
      lugar: f.lugar,
      equipo: f.equipo,
      bloque: f.bloque,
      musculos: f.musculos,
      impacto: f.impacto,
      zonasQueCarga: f.zonas_que_carga,
      contraindicaciones: f.contraindicaciones,
      dosis: f.dosis,
      ficha: f.ficha,
      fuente: f.fuente,
      estado: f.estado,
    })),
  );
  cache = { datos, hasta: Date.now() + DURACION_CACHE_MS };
  return datos;
}
