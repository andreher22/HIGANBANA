import { PATRONES_FUERZA, type Ejercicio, type Patron } from "@higanbana/shared";
import { barajar } from "./azar";

export type Huecos = { A: Ejercicio[]; B: Ejercicio[]; C: Ejercicio[] };

type Opciones = {
  /** Nivel autopercibido 1 a 3. */
  nivel: number;
  /** Número de sesión de fuerza en la semana (0, 1, 2…): alterna ejercicios. */
  indiceSesion: number;
  azar: () => number;
  /** Ejercicios en los que la usuaria ya ganó subir de variante (progresión doble). */
  subirVariante?: ReadonlySet<number>;
  /** Ejercicios que deben bajar a la variante más fácil (regresión, estudio P3). */
  bajarVariante?: ReadonlySet<number>;
};

/**
 * Si un patrón se queda sin opciones (por ejemplo, dolor de rodilla quita todas las
 * sentadillas), se sustituye por otro patrón de la misma zona del cuerpo que no la cargue
 * (estudio, sección 6: "el motor excluye o sustituye esos ejercicios").
 */
const SUSTITUTO: Partial<Record<Patron, Patron>> = {
  sentadilla: "bisagra",
  bisagra: "gluteo_medio",
};

/** Patrones del bloque B: más trabajo de piernas y core. */
const PATRONES_B: Patron[] = ["sentadilla", "bisagra", "core"];

/**
 * Paso 4: cada sesión de fuerza tiene un hueco por patrón (sentadilla, bisagra,
 * empuje, jalón y core) para el bloque A, y huecos complementarios para B y C.
 */
export function llenarHuecos(catalogo: readonly Ejercicio[], o: Opciones): Huecos {
  const usados = new Set<number>();
  const tomar = (e: Ejercicio | undefined) => {
    if (e) usados.add(e.id);
    return e;
  };

  const A: Ejercicio[] = [];
  for (const patron of PATRONES_FUERZA) {
    const deA = (p: Patron) =>
      catalogo.filter((e) => e.patron === p && !usados.has(e.id) && (e.bloque === "A" || e.bloque === "B"));
    const cualquiera = (p: Patron) =>
      catalogo.filter((e) => e.patron === p && !usados.has(e.id) && e.bloque !== "calentamiento");
    let candidatos = deA(patron);
    if (!candidatos.length) candidatos = cualquiera(patron);
    const sustituto = SUSTITUTO[patron];
    if (!candidatos.length && sustituto) {
      candidatos = deA(sustituto).length ? deA(sustituto) : cualquiera(sustituto);
    }
    let elegido = elegirPorNivel(candidatos, o);
    if (elegido && o.bajarVariante?.has(elegido.id)) {
      elegido = varianteMasFacil(elegido, catalogo) ?? elegido;
    } else if (elegido && o.subirVariante?.has(elegido.id)) {
      elegido = varianteMasDificil(elegido, catalogo) ?? elegido;
    }
    const e = tomar(elegido);
    if (e) A.push(e);
  }

  const B: Ejercicio[] = [];
  for (const patron of PATRONES_B) {
    const candidatos = catalogo.filter(
      (e) => e.patron === patron && !usados.has(e.id) && e.bloque !== "calentamiento",
    );
    // En B se prefieren los ejercicios marcados como complementarios.
    const preferidos = candidatos.filter((e) => e.bloque === "B");
    const e = tomar(elegirPorNivel(preferidos.length ? preferidos : candidatos, o));
    if (e) B.push(e);
  }

  const C = barajar(
    catalogo.filter((e) => e.bloque === "C" && !usados.has(e.id)),
    o.azar,
  ).slice(0, 3);

  return { A, B, C };
}

/**
 * Elige el ejercicio más cercano al nivel de la usuaria. Entre los empatados,
 * alterna según la sesión para que el cuerpo completo varíe durante la semana.
 */
function elegirPorNivel(candidatos: readonly Ejercicio[], o: Opciones): Ejercicio | undefined {
  if (candidatos.length === 0) return undefined;
  const puntaje = (e: Ejercicio) => Math.abs(e.nivel - o.nivel) + (e.bloque === "A" ? 0 : 0.5);
  const mejor = Math.min(...candidatos.map(puntaje));
  const empatados = barajar(
    [...candidatos].sort((a, b) => a.id - b.id).filter((e) => puntaje(e) <= mejor + 0.5),
    o.azar,
  );
  return empatados[o.indiceSesion % empatados.length];
}

/** La variante siguiente de la misma familia (el nivel más bajo por encima del actual). */
export function varianteMasDificil(
  e: Ejercicio,
  catalogo: readonly Ejercicio[],
): Ejercicio | undefined {
  return catalogo
    .filter((x) => x.familia === e.familia && x.nivel > e.nivel)
    .sort((a, b) => a.nivel - b.nivel || a.id - b.id)[0];
}

/** La variante anterior de la misma familia (el nivel más alto por debajo del actual). */
export function varianteMasFacil(
  e: Ejercicio,
  catalogo: readonly Ejercicio[],
): Ejercicio | undefined {
  return catalogo
    .filter((x) => x.familia === e.familia && x.nivel < e.nivel)
    .sort((a, b) => b.nivel - a.nivel || a.id - b.id)[0];
}
