// Punto de entrada para Vercel: exporta la app de Hono por defecto.
import { crearApp } from "./app";
import { leerEnv } from "./env";

const env = leerEnv();
export default crearApp(env);
