import { Hono } from "hono";
import { cors } from "hono/cors";
import { secureHeaders } from "hono/secure-headers";
import { requiereSesion } from "./auth";
import { limitarEscrituras } from "./limite";
import type { Env } from "./env";
import { reportarError } from "./errores";
import { checkins } from "./routes/checkins";
import { consentimientos } from "./routes/consentimientos";
import { cuenta } from "./routes/cuenta";
import { cuestionario } from "./routes/cuestionario";
import { health } from "./routes/health";
import { hoy } from "./routes/hoy";
import { plan } from "./routes/plan";
import { preferencias } from "./routes/preferencias";
import { progreso } from "./routes/progreso";
import { sesiones } from "./routes/sesiones";
import { yo } from "./routes/yo";
import type { AppEnv } from "./tipos";

export type Config = Pick<
  Env,
  "WEB_ORIGIN" | "SUPABASE_URL" | "SUPABASE_PUBLISHABLE_KEY" | "SUPABASE_SECRET_KEY"
> & { LIMITE_ESCRITURAS_POR_MINUTO?: number };

export function crearApp(config: Config) {
  const origenes = config.WEB_ORIGIN.split(",").map((o) => o.trim());
  const app = new Hono<AppEnv>().basePath("/api");

  app.use("*", secureHeaders());
  app.use(
    "*",
    cors({
      origin: origenes,
      allowHeaders: ["Authorization", "Content-Type"],
      allowMethods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    }),
  );

  // Pública
  app.route("/health", health);

  // Privadas: todas pasan por la verificación del token
  const sesion = requiereSesion(config);
  const limite = limitarEscrituras({ maximo: config.LIMITE_ESCRITURAS_POR_MINUTO ?? 30 });
  const privadas = {
    "/yo": yo,
    "/consentimientos": consentimientos,
    "/cuestionario": cuestionario,
    "/plan": plan,
    "/hoy": hoy,
    "/checkins": checkins,
    "/sesiones": sesiones,
    "/progreso": progreso,
    "/preferencias": preferencias,
    "/cuenta": cuenta(config),
  };
  for (const [ruta, rutas] of Object.entries(privadas)) {
    app.use(ruta, sesion, limite);
    app.use(`${ruta}/*`, sesion, limite);
    app.route(ruta, rutas);
  }

  app.notFound((c) => c.json({ error: "no_encontrado" }, 404));
  app.onError((err, c) => {
    console.error(err);
    reportarError(err);
    return c.json({ error: "error_interno" }, 500);
  });

  return app;
}

export type App = ReturnType<typeof crearApp>;
