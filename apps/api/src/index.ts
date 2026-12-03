// Punto de entrada para Vercel: exporta la app de Hono por defecto.
import { crearApp } from "./app";
import { leerEnv } from "./env";
import { iniciarSentry } from "./errores";

const env = leerEnv();
iniciarSentry(env.SENTRY_DSN, process.env.VERCEL_ENV ?? "local");
export default crearApp(env);
