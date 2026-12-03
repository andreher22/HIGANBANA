import { createClient } from "@supabase/supabase-js";
import { Hono } from "hono";
import type { AppEnv } from "../tipos";

const TABLAS_PROPIAS = [
  ["consentimientos", "usuario_id"],
  ["perfil_seguridad", "usuario_id"],
  ["preferencias", "usuario_id"],
  ["checkins", "usuario_id"],
  ["planes", "usuario_id"],
  ["sesiones", "usuario_id"],
  ["series_registradas", "usuario_id"],
  ["dolor_reportado", "usuario_id"],
] as const;

export type ConfigCuenta = { SUPABASE_URL: string; SUPABASE_SECRET_KEY: string };

/** Derechos de acceso (exportar) y cancelación (borrar la cuenta). */
export function cuenta(config: ConfigCuenta) {
  return new Hono<AppEnv>()
    .get("/exportar", async (c) => {
      const db = c.get("db");
      const { id, correo } = c.get("usuaria");
      const perfil = await db.from("perfiles").select("*").eq("id", id).maybeSingle();
      if (perfil.error) throw perfil.error;
      const datos: Record<string, unknown> = { perfil: perfil.data };
      for (const [tabla, col] of TABLAS_PROPIAS) {
        const r = await db.from(tabla).select("*").eq(col, id);
        if (r.error) throw r.error;
        datos[tabla] = r.data;
      }
      c.header("Content-Disposition", 'attachment; filename="higanbana-mis-datos.json"');
      return c.json({ exportadoEn: new Date().toISOString(), cuenta: { id, correo }, ...datos });
    })
    // Borra la usuaria de Auth; todas sus tablas se borran en cascada.
    .delete("/", async (c) => {
      const { id } = c.get("usuaria");
      // La clave secreta solo vive en la API (nunca llega a la web).
      const admin = createClient(config.SUPABASE_URL, config.SUPABASE_SECRET_KEY, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { error } = await admin.auth.admin.deleteUser(id);
      if (error) throw error;
      return c.body(null, 204);
    });
}
