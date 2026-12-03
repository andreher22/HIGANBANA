import { ConsentimientosInputSchema, VERSION_AVISO } from "@higanbana/shared";
import { Hono } from "hono";
import { leerConsentimientos } from "../datos/consentimientos";
import type { AppEnv } from "../tipos";
import { validarCuerpo } from "../validar";

export const consentimientos = new Hono<AppEnv>()
  .get("/", async (c) => {
    const { id } = c.get("usuaria");
    return c.json(await leerConsentimientos(c.get("db"), id));
  })
  // Guarda las dos casillas como filas nuevas del historial (nunca edita).
  .post("/", async (c) => {
    const v = await validarCuerpo(c, ConsentimientosInputSchema);
    if (!v.ok) return v.respuesta;
    const { id } = c.get("usuaria");
    const db = c.get("db");
    const { error } = await db.from("consentimientos").insert([
      { usuario_id: id, tipo: "aviso_privacidad", version_aviso: VERSION_AVISO, aceptado: true },
      { usuario_id: id, tipo: "datos_salud", version_aviso: VERSION_AVISO, aceptado: v.datos.datosSalud },
    ]);
    if (error) throw error;
    return c.json(await leerConsentimientos(db, id), 201);
  })
  // Retirar el consentimiento de salud: nueva fila con aceptado=false y se borran
  // los datos de salud guardados (perfil_seguridad y check-ins).
  .delete("/datos-salud", async (c) => {
    const { id } = c.get("usuaria");
    const db = c.get("db");
    const { error } = await db.from("consentimientos").insert({
      usuario_id: id,
      tipo: "datos_salud",
      version_aviso: VERSION_AVISO,
      aceptado: false,
    });
    if (error) throw error;
    await db.from("perfil_seguridad").delete().eq("usuario_id", id);
    await db.from("checkins").delete().eq("usuario_id", id);
    return c.json(await leerConsentimientos(db, id));
  });
