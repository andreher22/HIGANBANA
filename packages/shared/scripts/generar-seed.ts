// pnpm seed:generar → escribe supabase/seed.sql desde el catálogo JSON.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { CATALOGO } from "../src/catalogo";
import { generarSeedSql } from "../src/catalogo/seed";

const destino = fileURLToPath(new URL("../../../supabase/seed.sql", import.meta.url));
writeFileSync(destino, generarSeedSql(CATALOGO));
console.log(`seed.sql generado con ${CATALOGO.length} ejercicios`);
