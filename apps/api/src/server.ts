// Servidor local con Node (pnpm dev). En Vercel se usa src/index.ts.
import { serve } from "@hono/node-server";
import { crearApp } from "./app";
import { leerEnv } from "./env";
import { iniciarSentry } from "./errores";

const env = leerEnv();
iniciarSentry(env.SENTRY_DSN, process.env.VERCEL_ENV ?? "local");
const app = crearApp(env);

serve({ fetch: app.fetch, port: env.PORT }, (info) => {
  console.log(`API de Higanbana en http://localhost:${info.port}/api/health`);
});
