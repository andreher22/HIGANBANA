import { Hono } from "hono";
import { cors } from "hono/cors";
import { secureHeaders } from "hono/secure-headers";
import { requiereSesion } from "./auth";
import type { Env } from "./env";
import { consentimientos } from "./routes/consentimientos";
import { cuestionario } from "./routes/cuestionario";
import { health } from "./routes/health";
import { plan } from "./routes/plan";
import { yo } from "./routes/yo";
import type { AppEnv } from "./tipos";

export type Config = Pick<Env, "WEB_ORIGIN" | "SUPABASE_URL" | "SUPABASE_PUBLISHABLE_KEY">;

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
  app.use("/yo/*", sesion);
  app.use("/consentimientos/*", sesion);
  app.use("/cuestionario/*", sesion);
  app.use("/plan/*", sesion);
  app.route("/yo", yo);
  app.route("/consentimientos", consentimientos);
  app.route("/cuestionario", cuestionario);
  app.route("/plan", plan);

  app.notFound((c) => c.json({ error: "no_encontrado" }, 404));
  app.onError((err, c) => {
    console.error(err);
    return c.json({ error: "error_interno" }, 500);
  });

  return app;
}

export type App = ReturnType<typeof crearApp>;
