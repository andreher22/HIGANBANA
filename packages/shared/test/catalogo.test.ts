import { describe, expect, it } from "vitest";
import { CATALOGO } from "../src/catalogo";
import { PATRONES_FUERZA, semanaISO } from "../src";

describe("catálogo", () => {
  it("tiene las 20 fichas de casa, validadas con Zod y marcadas como borrador", () => {
    expect(CATALOGO).toHaveLength(20);
    expect(CATALOGO.every((e) => e.estado === "borrador")).toBe(true);
  });

  it("cada patrón de fuerza tiene al menos un ejercicio de bloque A", () => {
    for (const p of PATRONES_FUERZA) {
      expect(CATALOGO.some((e) => e.patron === p && e.bloque === "A")).toBe(true);
    }
  });

  it("toda ficha tiene fuente", () => {
    expect(CATALOGO.every((e) => e.fuente.length > 0)).toBe(true);
  });
});

describe("semanaISO", () => {
  it("calcula la semana ISO", () => {
    expect(semanaISO(new Date("2027-01-25T12:00:00Z"))).toBe("2027-W04");
    expect(semanaISO(new Date("2027-01-01T12:00:00Z"))).toBe("2026-W53");
    expect(semanaISO(new Date("2026-12-03T12:00:00Z"))).toBe("2026-W49");
  });
});

import { readFileSync } from "node:fs";
import { generarSeedSql } from "../src/catalogo/seed";

describe("seed.sql", () => {
  it("está al día con el catálogo JSON (si falla: pnpm seed:generar)", () => {
    const actual = readFileSync(new URL("../../../supabase/seed.sql", import.meta.url), "utf8");
    expect(actual.replace(/\r\n/g, "\n")).toBe(generarSeedSql(CATALOGO));
  });
});
