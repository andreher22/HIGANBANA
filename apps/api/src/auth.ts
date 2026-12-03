import { createClient } from "@supabase/supabase-js";
import { createMiddleware } from "hono/factory";
import type { AppEnv } from "./tipos";

export type ConfigSupabase = { SUPABASE_URL: string; SUPABASE_PUBLISHABLE_KEY: string };

/**
 * Verifica el token de Supabase en cada ruta privada y deja `c.get("usuaria")`
 * y `c.get("db")` (cliente con el token de la usuaria, así el RLS es el segundo candado).
 */
export function requiereSesion(config: ConfigSupabase) {
  return createMiddleware<AppEnv>(async (c, next) => {
    const encabezado = c.req.header("Authorization") ?? "";
    const token = encabezado.startsWith("Bearer ") ? encabezado.slice(7) : "";
    if (!token) return c.json({ error: "sin_sesion" }, 401);

    const db = createClient(config.SUPABASE_URL, config.SUPABASE_PUBLISHABLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${token}` } },
    });

    // getUser valida el token con el servidor de Auth (no solo decodifica el JWT).
    const { data, error } = await db.auth.getUser(token);
    if (error || !data.user) return c.json({ error: "sesion_invalida" }, 401);

    c.set("usuaria", { id: data.user.id, correo: data.user.email ?? null });
    c.set("db", db);
    await next();
  });
}
