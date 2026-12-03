// Empaqueta la API en un solo archivo para Vercel (decisión 0012, plan B).
// Vercel compila cada archivo por separado y Node no resuelve los imports sin
// extensión ni los paquetes del monorepo en TypeScript; con un solo archivo
// (que ya incluye packages/shared y packages/engine) eso deja de importar.
import { build } from "esbuild";

await build({
  entryPoints: ["src/index.ts"],
  outfile: "dist/server.mjs",
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node22",
  sourcemap: true,
  // Sentry usa carga dinámica de módulos: se queda como dependencia normal.
  external: ["@sentry/node"],
  // Algunas dependencias usan require(); en ESM hay que crearlo.
  banner: {
    js: "import { createRequire as __crearRequire } from 'node:module'; const require = __crearRequire(import.meta.url);",
  },
  logLevel: "info",
});
