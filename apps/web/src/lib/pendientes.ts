import { api } from "./api";

// Si se va la señal, las series se guardan aquí y se reintentan (plan, fase 4).
const CLAVE = "higanbana:series-pendientes";

export type Pendiente = {
  sesionId: number;
  ejercicioId: number;
  dificultad: "facil" | "bien" | "dificil" | "no_pude_mas";
  series: { numero: number; reps: number }[];
};

function leer(): Pendiente[] {
  try {
    return JSON.parse(localStorage.getItem(CLAVE) ?? "[]") as Pendiente[];
  } catch {
    return [];
  }
}

function escribir(lista: Pendiente[]) {
  localStorage.setItem(CLAVE, JSON.stringify(lista));
}

export function cuantosPendientes(): number {
  return leer().length;
}

/** Agrega a la cola (reemplaza si ya estaba ese ejercicio) e intenta enviar todo. */
export async function guardarSeries(p: Pendiente): Promise<boolean> {
  const lista = leer().filter((x) => !(x.sesionId === p.sesionId && x.ejercicioId === p.ejercicioId));
  escribir([...lista, p]);
  return enviarPendientes();
}

let enviando: Promise<boolean> | null = null;

/** Envía la cola en orden. Devuelve true si quedó vacía. */
export function enviarPendientes(): Promise<boolean> {
  enviando ??= (async () => {
    try {
      for (const p of leer()) {
        try {
          await api.post(`/sesiones/${p.sesionId}/series`, {
            ejercicioId: p.ejercicioId,
            dificultad: p.dificultad,
            series: p.series,
          });
        } catch (e) {
          // 4xx (no es de red): se descarta para no reintentar para siempre.
          const estado = (e as { estado?: number }).estado;
          if (!estado || estado >= 500) return false;
        }
        escribir(leer().filter((x) => !(x.sesionId === p.sesionId && x.ejercicioId === p.ejercicioId)));
      }
      return true;
    } finally {
      enviando = null;
    }
  })();
  return enviando;
}

if (typeof window !== "undefined") {
  window.addEventListener("online", () => void enviarPendientes());
}
