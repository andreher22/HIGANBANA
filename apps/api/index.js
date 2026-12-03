// Punto de entrada que usa Vercel (Hono busca index.js en la raíz del proyecto
// antes que src/). Carga la API ya empaquetada por build.mjs en `pnpm build`.
// El import de "hono" es para que Vercel detecte el framework.
import "hono";
export { default } from "./dist/server.mjs";
