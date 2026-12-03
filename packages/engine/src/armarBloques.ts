import type { Bloque, Ejercicio } from "@higanbana/shared";
import type { Huecos } from "./llenarHuecos";

export type EjercicioEnBloque = { ejercicio: Ejercicio; bloque: Bloque };

/**
 * Paso 5: ordena en A (indispensable, unos 15 min), B y C según los minutos.
 * 15 min = solo A · 30 min = A y B · 45 min = A, B y C.
 */
export function armarBloques(h: Huecos, minutos: 15 | 30 | 45): EjercicioEnBloque[] {
  const con = (lista: Ejercicio[], bloque: Bloque) => lista.map((ejercicio) => ({ ejercicio, bloque }));
  const resultado = con(h.A, "A");
  if (minutos >= 30) resultado.push(...con(h.B, "B"));
  if (minutos >= 45) resultado.push(...con(h.C, "C"));
  return resultado;
}
