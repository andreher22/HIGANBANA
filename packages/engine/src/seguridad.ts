import type { PerfilSeguridad } from "@higanbana/shared";

export type ResultadoSeguridad =
  | { tipo: "bloqueado"; motivo: "menor_de_edad" }
  | { tipo: "consultar_profesional"; motivo: "sintomas_con_esfuerzo" }
  | { tipo: "solo_caminar"; motivo: "embarazo_o_posparto" }
  | {
      tipo: "limitar_intensidad";
      motivo: "condicion_cardiometabolica" | "lesion_reciente" | "cirugia_ultimo_anio";
    }
  | { tipo: "ok" };

export type TipoSeguridad = ResultadoSeguridad["tipo"];

/**
 * Filtro de seguridad (estudio, secciones 7 y 13).
 * El orden importa: primero lo que bloquea, después lo que limita.
 */
export function evaluarSeguridad(p: PerfilSeguridad): ResultadoSeguridad {
  if (p.edad < 18) return { tipo: "bloqueado", motivo: "menor_de_edad" };
  if (p.sintomasConEsfuerzo) {
    return { tipo: "consultar_profesional", motivo: "sintomas_con_esfuerzo" };
  }
  if (p.embarazoOPosparto) return { tipo: "solo_caminar", motivo: "embarazo_o_posparto" };
  if (p.condicionCardiometabolica) {
    return { tipo: "limitar_intensidad", motivo: "condicion_cardiometabolica" };
  }
  if (p.lesionReciente) return { tipo: "limitar_intensidad", motivo: "lesion_reciente" };
  if (p.cirugiaUltimoAnio) return { tipo: "limitar_intensidad", motivo: "cirugia_ultimo_anio" };
  return { tipo: "ok" };
}

/** ¿Con este resultado el motor puede generar una rutina automática? */
export function puedeGenerarRutina(r: ResultadoSeguridad): boolean {
  return r.tipo === "ok" || r.tipo === "limitar_intensidad";
}
