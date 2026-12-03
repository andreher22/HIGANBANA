import { aTextoFecha, CheckinSchema, fechaLocal } from "@higanbana/shared";
import { Hono } from "hono";
import { leerConsentimientos } from "../datos/consentimientos";
import type { AppEnv } from "../tipos";
import { validarCuerpo } from "../validar";

/** Check-in de hoy: horas de sueño y ánimo (datos de salud: requieren consentimiento). */
export const checkins = new Hono<AppEnv>().post("/", async (c) => {
  const v = await validarCuerpo(c, CheckinSchema);
  if (!v.ok) return v.respuesta;
  const db = c.get("db");
  const { id } = c.get("usuaria");
  if (!(await leerConsentimientos(db, id)).datosSalud) {
    return c.json({ error: "sin_consentimiento_salud" }, 403);
  }
  const { error } = await db.from("checkins").upsert(
    { usuario_id: id, fecha: aTextoFecha(fechaLocal()), horas_sueno: v.datos.horasSueno, animo: v.datos.animo },
    { onConflict: "usuario_id,fecha" },
  );
  if (error) throw error;
  return c.json(v.datos, 201);
});
