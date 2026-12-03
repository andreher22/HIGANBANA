import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";

// Carga apps/api/.env (lo crea `pnpm env:local`) para conectarse a Supabase local.
export default defineConfig({
  test: {
    include: ["test/integracion/**/*.test.ts"],
    env: loadEnv("", process.cwd(), ""),
    testTimeout: 20_000,
    hookTimeout: 30_000,
    fileParallelism: false,
  },
});
