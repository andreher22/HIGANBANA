import { fechaLocal, semanaISO } from "@higanbana/shared";
import { Hono } from "hono";
import { leerCatalogo } from "../datos/catalogo";
import { decisionesDeProgresion } from "../servicios/progresion";
import type { AppEnv } from "../tipos";

/** Semana ISO anterior: "2027-W01" → "2026-W53". */
function semanaAnterior(semana: string): string {
  const [a, w] = semana.split("-W").map(Number) as [number, number];
  // Jueves de esa semana menos 7 días
  const ene4 = new Date(Date.UTC(a, 0, 4));
  const lunes = new Date(ene4);
  lunes.setUTCDate(ene4.getUTCDate() - ((ene4.getUTCDay() || 7) - 1) + (w - 1) * 7 - 7);
  return semanaISO(lunes);
}

/** Días completados por semana, racha de semanas y ejercicios listos para subir de variante. */
export const progreso = new Hono<AppEnv>().get("/", async (c) => {
  const db = c.get("db");
  const { id } = c.get("usuaria");
  const { data, error } = await db
    .from("sesiones")
    .select("bloques_hechos, planes!inner(semana)")
    .eq("usuario_id", id);
  if (error) throw error;

  const diasPorSemana = new Map<string, number>();
  for (const s of data ?? []) {
    const semana = (s.planes as unknown as { semana: string }).semana;
    // Con el bloque A ya cuenta el día.
    if ((s.bloques_hechos as string[]).includes("A")) {
      diasPorSemana.set(semana, (diasPorSemana.get(semana) ?? 0) + 1);
    }
  }

  // Racha: semanas seguidas con al menos un día completo (la actual cuenta si ya tiene uno).
  let semana = semanaISO(fechaLocal());
  if (!diasPorSemana.has(semana)) semana = semanaAnterior(semana);
  let racha = 0;
  while (diasPorSemana.has(semana)) {
    racha += 1;
    semana = semanaAnterior(semana);
  }

  const catalogo = await leerCatalogo(db);
  const nombres = new Map(catalogo.map((e) => [e.id, e.nombre]));
  const subieron = (await decisionesDeProgresion(db, id, catalogo))
    .filter((d) => d.decision === "subir_variante")
    .map((d) => ({ ejercicioId: d.ejercicioId, nombre: nombres.get(d.ejercicioId) ?? "" }));

  return c.json({
    semanas: [...diasPorSemana]
      .map(([s, dias]) => ({ semana: s, dias }))
      .sort((a, b) => b.semana.localeCompare(a.semana))
      .slice(0, 12),
    totalDias: [...diasPorSemana.values()].reduce((a, b) => a + b, 0),
    rachaSemanas: racha,
    subieronDeVariante: subieron,
  });
});
