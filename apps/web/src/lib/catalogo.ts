import type { Ejercicio } from "@higanbana/shared";
import { CATALOGO } from "@higanbana/shared/catalogo";

// El mismo catálogo JSON que se carga en la base (supabase/seed.sql).
const porId = new Map<number, Ejercicio>(CATALOGO.map((e) => [e.id, e]));

export function ejercicio(id: number): Ejercicio | undefined {
  return porId.get(id);
}

export const NOMBRE_DIA = ["", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

export const NOMBRE_TIPO = { fuerza: "Fuerza", suave: "Suave", respira: "Respira" } as const;
