// Crea apps/api/.env y apps/web/.env.local con las claves de Supabase LOCAL.
// Uso: pnpm env:local  (con Supabase encendido: pnpm db:start)
// Estos archivos están en .gitignore: nunca se suben.
import { execSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const salida = execSync("pnpm exec supabase status -o json", { encoding: "utf8" });
const inicio = salida.indexOf("{");
const s = JSON.parse(salida.slice(inicio));

const url = s.API_URL;
const publica = s.PUBLISHABLE_KEY ?? s.ANON_KEY;
const secreta = s.SECRET_KEY ?? s.SERVICE_ROLE_KEY;
if (!url || !publica || !secreta) {
  console.error("No pude leer las claves de `supabase status`:", Object.keys(s));
  process.exit(1);
}

writeFileSync(
  "apps/api/.env",
  [
    `SUPABASE_URL=${url}`,
    `SUPABASE_PUBLISHABLE_KEY=${publica}`,
    `SUPABASE_SECRET_KEY=${secreta}`,
    "WEB_ORIGIN=http://localhost:5173,http://127.0.0.1:5173",
    "PORT=8787",
    "",
  ].join("\n"),
);
writeFileSync(
  "apps/web/.env.local",
  [
    `VITE_SUPABASE_URL=${url}`,
    `VITE_SUPABASE_PUBLISHABLE_KEY=${publica}`,
    "VITE_API_URL=http://localhost:8787",
    "",
  ].join("\n"),
);
console.log("Listo: apps/api/.env y apps/web/.env.local (Supabase local).");
