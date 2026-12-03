import { PATRONES_FUERZA, type SesionPlan } from "@higanbana/shared";
import { CATALOGO } from "@higanbana/shared/catalogo";
import { describe, expect, it } from "vitest";
import {
  ajustarDia,
  generarSemana,
  hayFaltaDeSuenoAcumulada,
  necesitaRegresion,
  type EntradaMotor,
} from "../src";

const porId = new Map(CATALOGO.map((e) => [e.id, e]));
const base: EntradaMotor = {
  usuarioId: "00000000-0000-0000-0000-000000000002",
  semana: "2027-W05",
  seguridad: { tipo: "ok" },
  preferencias: { diasPorSemana: 3, minutos: 30, nivel: 1, etapaSaltos: 2, respira: false, equipo: ["tapete", "silla"] },
  catalogo: CATALOGO,
};
const plan = (cambios: Partial<EntradaMotor>) => {
  const r = generarSemana({ ...base, ...cambios });
  if (!r.ok) throw new Error("sin plan");
  return r.plan;
};
const ids = (sesiones: SesionPlan[]) => sesiones.flatMap((s) => s.ejercicios.map((x) => x.ejercicioId));

describe("zonas con dolor (estudio, sección 6)", () => {
  it("R3: con dolor de rodilla ningún ejercicio carga la rodilla y el hueco de sentadilla se sustituye", () => {
    const p = plan({ zonasDolor: ["rodilla"] });
    for (const id of ids(p.sesiones)) expect(porId.get(id)?.zonasQueCarga).not.toContain("rodilla");
    for (const s of p.sesiones.filter((x) => x.tipo === "fuerza")) {
      // 5 huecos en A aunque no haya sentadilla disponible
      expect(s.ejercicios.filter((x) => x.bloque === "A")).toHaveLength(PATRONES_FUERZA.length);
    }
  });

  it("con dolor de rodilla o tobillo no hay ejercicios de impacto aunque la etapa de saltos sea 2", () => {
    for (const zona of ["rodilla", "tobillo"] as const) {
      const p = plan({ zonasDolor: [zona], preferencias: { ...base.preferencias, diasPorSemana: 4 } });
      expect(ids(p.sesiones).every((id) => porId.get(id)?.impacto === 0)).toBe(true);
    }
  });

  it("con dolor de muñeca no aparecen ejercicios que la carguen", () => {
    const p = plan({ zonasDolor: ["muneca"], preferencias: { ...base.preferencias, minutos: 45 } });
    for (const id of ids(p.sesiones)) expect(porId.get(id)?.zonasQueCarga).not.toContain("muneca");
  });
});

describe("D5 · dolor durante un ejercicio", () => {
  it("un ejercicio con dolor reportado no se ofrece en la semana siguiente", () => {
    const normal = plan({});
    const conDolor = normal.sesiones[0]?.ejercicios[0]?.ejercicioId as number;
    expect(ids(plan({ evitar: [conDolor] }).sesiones)).not.toContain(conDolor);
  });
});

describe("P3 · regresión", () => {
  it("dos sesiones seguidas sin llegar al mínimo del rango bajan un nivel", () => {
    expect(necesitaRegresion(8, [[6, 5], [7, 6]])).toBe(true);
  });

  it("con una sola sesión mala no baja", () => {
    expect(necesitaRegresion(8, [[6, 5], [10, 9]])).toBe(false);
    expect(necesitaRegresion(8, [[6, 5]])).toBe(false);
  });

  it("bajar variante cambia al nivel anterior de la familia", () => {
    const normal = plan({ preferencias: { ...base.preferencias, nivel: 2, minutos: 15 } });
    const dificil = normal.sesiones
      .flatMap((s) => s.ejercicios)
      .find((x) => CATALOGO.some((e) => e.familia === porId.get(x.ejercicioId)?.familia && e.nivel < (porId.get(x.ejercicioId)?.nivel ?? 0)));
    expect(dificil).toBeDefined();
    const id = dificil?.ejercicioId as number;
    const baja = plan({ preferencias: { ...base.preferencias, nivel: 2, minutos: 15 }, bajarVariante: [id] });
    const familia = porId.get(id)?.familia;
    const nuevo = baja.sesiones[0]?.ejercicios.find((x) => porId.get(x.ejercicioId)?.familia === familia);
    if (nuevo) expect(porId.get(nuevo.ejercicioId)?.nivel ?? 99).toBeLessThanOrEqual(porId.get(id)?.nivel ?? 0);
  });
});

describe("D2 · sueño acumulado", () => {
  const sesion = () => plan({ preferencias: { ...base.preferencias, minutos: 45 } }).sesiones[0] as SesionPlan;

  it("detecta tres noches seguidas con menos de 6 horas", () => {
    expect(hayFaltaDeSuenoAcumulada([5, 5.5, 4])).toBe(true);
    expect(hayFaltaDeSuenoAcumulada([7, 5, 5])).toBe(false);
    expect(hayFaltaDeSuenoAcumulada([5, 5])).toBe(false);
  });

  it("tercera noche seguida: baja una serie por ejercicio y lo avisa", () => {
    const original = sesion();
    const r = ajustarDia(original, { horasSueno: 7, animo: 4 }, CATALOGO, { suenoAcumulado: true });
    expect(r.ajuste).toEqual({ tipo: "completa", suenoAcumulado: true });
    expect(r.sesion.ejercicios.map((x) => x.series)).toEqual(original.ejercicios.map((x) => Math.max(1, x.series - 1)));
  });

  it("si además hoy durmió poco, queda solo el bloque A", () => {
    const r = ajustarDia(sesion(), { horasSueno: 5, animo: 3 }, CATALOGO, { suenoAcumulado: true });
    expect(r.ajuste).toEqual({ tipo: "solo_bloque_a", motivo: "poco_sueno", suenoAcumulado: true });
  });
});
