import { createMiddleware } from "hono/factory";
import type { AppEnv } from "./tipos";

type Ventana = { inicio: number; cuenta: number };

/**
 * Límite de peticiones de escritura por usuaria (plan, fase 5: ~30 por minuto).
 * Ventana fija en memoria: en Vercel cada instancia lleva su propia cuenta, así que es
 * un freno contra abusos y errores en bucle, no un límite exacto. Si hace falta uno
 * global, se mueve a una tabla o a un servicio como Upstash.
 */
export function limitarEscrituras({ maximo = 30, ventanaMs = 60_000 } = {}) {
  const ventanas = new Map<string, Ventana>();
  return createMiddleware<AppEnv>(async (c, next) => {
    if (c.req.method === "GET" || c.req.method === "OPTIONS") return next();
    const clave = c.get("usuaria")?.id ?? c.req.header("x-forwarded-for") ?? "anonima";
    const ahora = Date.now();
    let v = ventanas.get(clave);
    if (!v || ahora - v.inicio >= ventanaMs) {
      v = { inicio: ahora, cuenta: 0 };
      ventanas.set(clave, v);
    }
    v.cuenta += 1;
    if (v.cuenta > maximo) {
      const segundos = Math.ceil((v.inicio + ventanaMs - ahora) / 1000);
      c.header("Retry-After", String(segundos));
      return c.json({ error: "demasiadas_peticiones" }, 429);
    }
    // Limpieza ocasional para que el mapa no crezca sin fin
    if (ventanas.size > 5000) {
      for (const [k, x] of ventanas) if (ahora - x.inicio >= ventanaMs) ventanas.delete(k);
    }
    await next();
  });
}
