import { Hono } from "hono";
import { leerConsentimientos } from "../datos/consentimientos";
import { leerPerfil } from "../datos/perfil";
import type { AppEnv } from "../tipos";

/** Estado de la cuenta: qué le falta a la usuaria para usar la app. */
export const yo = new Hono<AppEnv>().get("/", async (c) => {
  const { id, correo } = c.get("usuaria");
  const db = c.get("db");
  const [consentimientos, datos] = await Promise.all([leerConsentimientos(db, id), leerPerfil(db, id)]);
  return c.json({
    correo,
    consentimientos,
    ...datos,
    cuestionarioCompleto: Boolean(datos.perfil && datos.preferencias && datos.seguridad),
  });
});
