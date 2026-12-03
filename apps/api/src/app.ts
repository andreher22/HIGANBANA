import { Hono } from "hono";
import { cors } from "hono/cors";
import { secureHeaders } from "hono/secure-headers";
import type { Env } from "./env";
import { health } from "./routes/health";

export type Config = Pick<Env, "WEB_ORIGIN">;

export function crearApp(config: Config) {
  const origenes = config.WEB_ORIGIN.split(",").map((o) => o.trim());
  const app = new Hono().basePath("/api");

  app.use("*", secureHeaders());
  app.use("*", cors({ origin: origenes, allowHeaders: ["Authorization", "Content-Type"] }));

  app.route("/health", health);

  app.notFound((c) => c.json({ error: "no_encontrado" }, 404));
  app.onError((err, c) => {
    console.error(err);
    return c.json({ error: "error_interno" }, 500);
  });

  return app;
}

export type App = ReturnType<typeof crearApp>;
