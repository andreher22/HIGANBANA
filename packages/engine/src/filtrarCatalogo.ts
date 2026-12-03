import type { Contraindicacion, Ejercicio } from "@higanbana/shared";
import type { ResultadoSeguridad } from "./seguridad";

export type Zona = Ejercicio["zonasQueCarga"][number];

export type FiltroCatalogo = {
  lugar: "casa" | "gym";
  /** Equipo que la usuaria marcó en el cuestionario. */
  equipo: readonly string[];
  /** Escalera de saltos (estudio, sección 6): con 0 no hay impacto. */
  etapaSaltos: number;
  zonasDolor?: readonly Zona[];
  contraindicaciones?: readonly Contraindicacion[];
};

/** Equipo sin el que el ejercicio no se puede hacer. El tapete se recomienda, pero no es obligatorio. */
const EQUIPO_OBLIGATORIO = new Set(["silla", "escalon", "mancuerna"]);

/** Contraindicaciones que salen del cuestionario de seguridad y de las zonas con dolor. */
export function contraindicacionesDePerfil(
  seguridad: ResultadoSeguridad,
  zonasDolor: readonly Zona[] = [],
): Contraindicacion[] {
  const lista: Contraindicacion[] = [];
  // La pregunta junta corazón, presión alta, diabetes y riñón: se aplica la más conservadora.
  if (seguridad.tipo === "limitar_intensidad" && seguridad.motivo === "condicion_cardiometabolica") {
    lista.push("presion_alta");
  }
  const porZona: Partial<Record<Zona, Contraindicacion>> = {
    rodilla: "dolor_rodilla",
    espalda_baja: "dolor_espalda_baja",
    hombro: "dolor_hombro",
    muneca: "dolor_muneca",
  };
  for (const z of zonasDolor) {
    const c = porZona[z];
    if (c) lista.push(c);
  }
  return lista;
}

/** Paso 2: quita lo que la usuaria no puede o no debe hacer. */
export function filtrarCatalogo(catalogo: readonly Ejercicio[], f: FiltroCatalogo): Ejercicio[] {
  const zonas = new Set(f.zonasDolor ?? []);
  const contra = new Set(f.contraindicaciones ?? []);
  return catalogo.filter((e) => {
    if (e.lugar !== "ambos" && e.lugar !== f.lugar) return false;
    if (e.equipo.some((q) => EQUIPO_OBLIGATORIO.has(q) && !f.equipo.includes(q))) return false;
    if (e.impacto > f.etapaSaltos) return false;
    if (e.zonasQueCarga.some((z) => zonas.has(z))) return false;
    if (e.contraindicaciones.some((c) => contra.has(c))) return false;
    return true;
  });
}
