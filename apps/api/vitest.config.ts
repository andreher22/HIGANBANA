import { defineConfig } from "vitest/config";

// `pnpm test`: pruebas unitarias (sin base de datos).
// `pnpm test:integracion`: necesitan Supabase local encendido (pnpm db:start).
export default defineConfig({
  test: {
    exclude: ["**/node_modules/**", "test/integracion/**"],
  },
});
