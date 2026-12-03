import { ajustarDia } from "@higanbana/engine";
import { aTextoFecha, diaISO, fechaLocal, semanaISO } from "@higanbana/shared";
import { Hono } from "hono";
import { leerCatalogo } from "../datos/catalogo";
import { decisionesDeProgresion } from "../servicios/progresion";
import { obtenerPlan } from "../servicios/plan";
import type { AppEnv } from "../tipos";

/** La sesión de hoy, ya ajustada con el check-in, y lo que la usuaria lleva hecho. */
export const hoy = new Hono<AppEnv>().get("/", async (c) => {
  const db = c.get("db");
  const { id } = c.get("usuaria");
  const fecha = fechaLocal();
  const semana = semanaISO(fecha);
  const dia = diaISO(fecha);
  const catalogo = await leerCatalogo(db);

  // Si el plan de la semana aún no existe, se genera con lo que ganó en semanas anteriores.
  const subirVariante = (await decisionesDeProgresion(db, id, catalogo))
    .filter((d) => d.decision === "subir_variante")
    .map((d) => d.ejercicioId);
  const r = await obtenerPlan(db, id, semana, { subirVariante });
  if (!r.ok) return c.json(r, r.error === "sin_rutina" ? 409 : 422);

  const [checkin, registrada] = await Promise.all([
    db.from("checkins").select("horas_sueno, animo").eq("usuario_id", id).eq("fecha", aTextoFecha(fecha)).maybeSingle(),
    db.from("sesiones").select("id, bloques_hechos, terminada_en").eq("plan_id", r.id).eq("dia", dia).maybeSingle(),
  ]);
  if (checkin.error) throw checkin.error;
  if (registrada.error) throw registrada.error;

  const datosCheckin = checkin.data
    ? { horasSueno: Number(checkin.data.horas_sueno), animo: checkin.data.animo as number }
    : null;
  const delPlan = r.plan.sesiones.find((s) => s.dia === dia) ?? null;
  const ajustada = delPlan ? ajustarDia(delPlan, datosCheckin, catalogo) : null;
  const siguiente = r.plan.sesiones
    .map((s) => s.dia)
    .filter((d) => d > dia)
    .sort((a, b) => a - b)[0] ?? null;

  return c.json({
    fecha: aTextoFecha(fecha),
    semana,
    dia,
    planId: r.id,
    plan: r.plan,
    sesion: ajustada?.sesion ?? null,
    ajuste: ajustada?.ajuste ?? null,
    checkin: datosCheckin,
    registro: registrada.data
      ? {
          id: registrada.data.id,
          bloquesHechos: registrada.data.bloques_hechos as string[],
          terminada: Boolean(registrada.data.terminada_en),
        }
      : null,
    siguienteDia: siguiente,
  });
});
