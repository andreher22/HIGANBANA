import { describe, expect, it } from "vitest";
import { calcularEdad, CuestionarioSchema, ConsentimientosInputSchema, VERSION_AVISO } from "../src";

const valido = {
  tu: { nombre: "Ana", fechaNacimiento: "2000-02-29" },
  seguridad: {
    sintomasConEsfuerzo: false,
    embarazoOPosparto: false,
    condicionCardiometabolica: false,
    lesionReciente: false,
    cirugiaUltimoAnio: false,
  },
  semana: { objetivo: "empezar", lugar: "casa", diasPorSemana: 3, minutos: 30 },
  partida: { nivel: 1, etapaSaltos: 0, respira: false },
};

describe("cuestionario", () => {
  it("acepta un cuestionario completo y pone equipo vacío por defecto", () => {
    const r = CuestionarioSchema.parse(valido);
    expect(r.semana.equipo).toEqual([]);
  });

  it("si falta un paso, dice cuál", () => {
    const { seguridad: _sin, ...incompleto } = valido;
    const r = CuestionarioSchema.safeParse(incompleto);
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.path).toEqual(["seguridad"]);
  });

  it("rechaza minutos que no son 15, 30 o 45", () => {
    const r = CuestionarioSchema.safeParse({ ...valido, semana: { ...valido.semana, minutos: 20 } });
    expect(r.success).toBe(false);
  });

  it("rechaza 6 días por semana (v1.0: de 2 a 5)", () => {
    const r = CuestionarioSchema.safeParse({
      ...valido,
      semana: { ...valido.semana, diasPorSemana: 6 },
    });
    expect(r.success).toBe(false);
  });
});

describe("consentimientos", () => {
  it("el aviso de privacidad es obligatorio; salud puede ser false", () => {
    expect(
      ConsentimientosInputSchema.safeParse({ avisoPrivacidad: true, datosSalud: false, version: VERSION_AVISO })
        .success,
    ).toBe(true);
    expect(
      ConsentimientosInputSchema.safeParse({ avisoPrivacidad: false, datosSalud: true, version: VERSION_AVISO })
        .success,
    ).toBe(false);
  });
});

describe("calcularEdad", () => {
  const hoy = new Date("2026-12-03T12:00:00Z");
  it("cuenta 18 años el día del cumpleaños", () => {
    expect(calcularEdad("2008-12-03", hoy)).toBe(18);
  });
  it("un día antes todavía tiene 17", () => {
    expect(calcularEdad("2008-12-04", hoy)).toBe(17);
  });
});
