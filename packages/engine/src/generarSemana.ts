import type { Ejercicio, EquipoCasa, SemanaPlan, SesionPlan } from "@higanbana/shared";
import { armarBloques } from "./armarBloques";
import { crearAzar } from "./azar";
import { dosificar } from "./dosificar";
import { elegirPlantilla } from "./elegirPlantilla";
import { contraindicacionesDePerfil, filtrarCatalogo, type Zona } from "./filtrarCatalogo";
import { llenarHuecos } from "./llenarHuecos";
import { puedeGenerarRutina, type ResultadoSeguridad } from "./seguridad";
import { validarSemana } from "./validarSemana";

export const VERSION_REGLAS = "1.0.0";

export type EntradaMotor = {
  /** Semilla: id de la usuaria + semana. */
  usuarioId: string;
  semana: string; // "2027-W04"
  seguridad: ResultadoSeguridad;
  preferencias: {
    diasPorSemana: number;
    minutos: 15 | 30 | 45;
    nivel: number;
    etapaSaltos: number;
    respira: boolean;
    equipo: readonly EquipoCasa[];
  };
  catalogo: readonly Ejercicio[];
  zonasDolor?: readonly Zona[];
  /** Ejercicios que ya ganaron subir de variante (progresión doble). */
  subirVariante?: readonly number[];
};

export type SalidaMotor =
  | { ok: true; plan: SemanaPlan; avisos: string[] }
  | { ok: false; seguridad: ResultadoSeguridad };

/** El motor completo: perfil → semana de sesiones. TypeScript puro, sin base de datos. */
export function generarSemana(e: EntradaMotor): SalidaMotor {
  // 1. Seguridad: si bloquea, no hay rutina automática.
  if (!puedeGenerarRutina(e.seguridad)) return { ok: false, seguridad: e.seguridad };
  const limitar = e.seguridad.tipo === "limitar_intensidad";
  const p = e.preferencias;
  const azar = crearAzar(`${e.usuarioId}:${e.semana}`);

  // 2. Catálogo filtrado.
  const disponibles = filtrarCatalogo(e.catalogo, {
    lugar: "casa",
    equipo: p.equipo,
    etapaSaltos: p.etapaSaltos,
    zonasDolor: e.zonasDolor,
    contraindicaciones: contraindicacionesDePerfil(e.seguridad, e.zonasDolor),
  });

  // 3. Plantilla.
  const plantilla = elegirPlantilla(p.diasPorSemana);
  const subir = new Set(e.subirVariante ?? []);
  const sesiones: SesionPlan[] = [];
  let indiceFuerza = 0;

  for (const d of plantilla) {
    if (d.tipo === "fuerza") {
      // 4 a 6. Huecos, bloques y dosis.
      const huecos = llenarHuecos(disponibles, {
        nivel: p.nivel,
        indiceSesion: indiceFuerza++,
        azar,
        subirVariante: subir,
      });
      const ejercicios = armarBloques(huecos, p.minutos).map((x) =>
        dosificar(x, { nivel: p.nivel, limitarIntensidad: limitar }),
      );
      if (ejercicios.length) sesiones.push({ dia: d.dia, tipo: "fuerza", ejercicios });
    } else {
      const suave = sesionSuave(disponibles, d.dia, limitar);
      if (suave) sesiones.push(suave);
    }
  }

  // Respira: opcional, nunca con condición cardiometabólica (presión alta) ni embarazo.
  const respira = sesionRespira(disponibles, e.seguridad, p.respira, plantilla.map((d) => d.dia));
  if (respira) sesiones.push(respira);

  // 7. Validación de la semana.
  const { sesiones: validadas, avisos } = validarSemana(sesiones, e.catalogo);
  return {
    ok: true,
    plan: { semana: e.semana, versionReglas: VERSION_REGLAS, sesiones: validadas },
    avisos,
  };
}

/** Día suave: movilidad, core de nivel 1 y, si la etapa de saltos lo permite, cardio. */
function sesionSuave(disponibles: readonly Ejercicio[], dia: number, limitar: boolean): SesionPlan | null {
  const movilidad = disponibles.filter((x) => x.patron === "movilidad");
  const core = disponibles.filter((x) => x.patron === "core" && x.nivel === 1).slice(0, 2);
  const cardio = disponibles.filter((x) => x.patron === "cardio").slice(0, 1);
  const lista = [...movilidad, ...cardio, ...core];
  if (!lista.length) return null;
  return {
    dia,
    tipo: "suave",
    ejercicios: lista.map((ejercicio) => ({
      ...dosificar({ ejercicio, bloque: "A" }, { nivel: 1, limitarIntensidad: limitar }),
      rir: 3,
    })),
  };
}

function sesionRespira(
  disponibles: readonly Ejercicio[],
  seguridad: ResultadoSeguridad,
  quiere: boolean,
  diasOcupados: number[],
): SesionPlan | null {
  if (!quiere) return null;
  if (seguridad.tipo === "limitar_intensidad" && seguridad.motivo === "condicion_cardiometabolica") {
    return null;
  }
  const ejercicios = disponibles.filter((x) => x.patron === "respira");
  if (!ejercicios.length) return null; // las fichas de Respira aún no existen en el catálogo
  const dia = [7, 6, 4, 2].find((d) => !diasOcupados.includes(d)) ?? 7;
  return {
    dia,
    tipo: "respira",
    ejercicios: ejercicios.map((ejercicio) => ({
      ...dosificar({ ejercicio, bloque: "A" }, { nivel: 1, limitarIntensidad: true }),
      rir: 4,
    })),
  };
}
