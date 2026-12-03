import { PATRONES_FUERZA, type Ejercicio, type SesionPlan } from "@higanbana/shared";
import { CATALOGO } from "@higanbana/shared/catalogo";
import { describe, expect, it } from "vitest";
import {
  ajustarDia,
  elegirPlantilla,
  generarSemana,
  progresar,
  validarSemana,
  type EntradaMotor,
} from "../src";

const porId = new Map(CATALOGO.map((e) => [e.id, e]));
const ej = (id: number) => porId.get(id) as Ejercicio;

const base: EntradaMotor = {
  usuarioId: "00000000-0000-0000-0000-000000000001",
  semana: "2027-W04",
  seguridad: { tipo: "ok" },
  preferencias: {
    diasPorSemana: 3,
    minutos: 30,
    nivel: 1,
    etapaSaltos: 0,
    respira: false,
    equipo: ["tapete", "silla"],
  },
  catalogo: CATALOGO,
};

function plan(cambios: Partial<EntradaMotor> & { pref?: Partial<EntradaMotor["preferencias"]> } = {}) {
  const { pref, ...resto } = cambios;
  const r = generarSemana({ ...base, ...resto, preferencias: { ...base.preferencias, ...pref } });
  if (!r.ok) throw new Error(`sin plan: ${r.seguridad.tipo}`);
  return r.plan;
}

const ejerciciosDe = (s: SesionPlan) => s.ejercicios.map((x) => ej(x.ejercicioId));
const todos = (sesiones: SesionPlan[]) => sesiones.flatMap(ejerciciosDe);

describe("R · armado de rutina", () => {
  it("R1: 3 días en casa dan 3 sesiones de fuerza con todos los patrones en el bloque A", () => {
    const p = plan();
    expect(p.sesiones).toHaveLength(3);
    for (const s of p.sesiones) {
      expect(s.tipo).toBe("fuerza");
      const patrones = new Set(
        s.ejercicios.filter((x) => x.bloque === "A").map((x) => ej(x.ejercicioId).patron),
      );
      for (const pat of PATRONES_FUERZA) expect(patrones.has(pat)).toBe(true);
    }
  });

  it("R1: principiante termina con 2 o 3 repeticiones en reserva", () => {
    for (const x of plan().sesiones.flatMap((s) => s.ejercicios)) {
      expect(x.rir).toBeGreaterThanOrEqual(2);
    }
  });

  it("con etapa de saltos 0 no aparece ningún ejercicio de impacto (ni cuerda)", () => {
    for (const dias of [2, 3, 4, 5]) {
      const p = plan({ pref: { diasPorSemana: dias, etapaSaltos: 0, minutos: 45 } });
      expect(todos(p.sesiones).every((e) => e.impacto === 0)).toBe(true);
    }
  });

  it("con etapa de saltos 1, el día suave puede incluir cardio de impacto", () => {
    const p = plan({ pref: { diasPorSemana: 4, etapaSaltos: 1 } });
    const suave = p.sesiones.find((s) => s.tipo === "suave");
    expect(suave && ejerciciosDe(suave).some((e) => e.patron === "cardio")).toBe(true);
  });

  it("R4: con 15 minutos solo hay bloque A", () => {
    const p = plan({ pref: { minutos: 15 } });
    expect(p.sesiones.flatMap((s) => s.ejercicios).every((x) => x.bloque === "A")).toBe(true);
  });

  it("con 30 minutos hay bloques A y B; con 45, también C", () => {
    const bloques = (m: 30 | 45) =>
      new Set(plan({ pref: { minutos: m } }).sesiones.flatMap((s) => s.ejercicios.map((x) => x.bloque)));
    expect([...bloques(30)].sort()).toEqual(["A", "B"]);
    expect([...bloques(45)].sort()).toEqual(["A", "B", "C"]);
  });

  it("R5: sin silla ni escalón no aparece ningún ejercicio que los necesite", () => {
    const p = plan({ pref: { equipo: [], minutos: 45 } });
    for (const e of todos(p.sesiones)) {
      expect(e.equipo.includes("silla") || e.equipo.includes("escalon")).toBe(false);
    }
  });

  it("dolor de rodilla quita los ejercicios que cargan la rodilla", () => {
    const p = plan({ zonasDolor: ["rodilla"], pref: { minutos: 45 } });
    expect(todos(p.sesiones).every((e) => !e.zonasQueCarga.includes("rodilla"))).toBe(true);
  });

  it("plantillas: 2, 3, 4 y 5 días, nunca dos días seguidos de fuerza", () => {
    for (const dias of [2, 3, 4, 5]) {
      const pl = elegirPlantilla(dias);
      expect(pl).toHaveLength(dias);
      const fuerza = pl.filter((d) => d.tipo === "fuerza").map((d) => d.dia);
      for (let i = 1; i < fuerza.length; i++) {
        expect((fuerza[i] as number) - (fuerza[i - 1] as number)).toBeGreaterThanOrEqual(2);
      }
    }
    expect(elegirPlantilla(4).filter((d) => d.tipo === "suave")).toHaveLength(1);
  });

  it("semilla fija: la misma entrada da siempre la misma rutina", () => {
    expect(plan()).toEqual(plan());
  });

  it("el cuerpo completo alterna ejercicios entre sesiones de la semana", () => {
    const p = plan({ pref: { nivel: 2 } });
    const firmas = new Set(p.sesiones.map((s) => s.ejercicios.map((x) => x.ejercicioId).join(",")));
    expect(firmas.size).toBeGreaterThan(1);
  });

  it("no se pasa el tope de unas 10 series por patrón a la semana", () => {
    const p = plan({ pref: { nivel: 3, minutos: 45 } });
    const total = new Map<string, number>();
    for (const x of p.sesiones.flatMap((s) => s.ejercicios)) {
      const pat = ej(x.ejercicioId).patron;
      total.set(pat, (total.get(pat) ?? 0) + x.series);
    }
    for (const [pat, n] of total) {
      if (pat === "sentadilla" || pat === "bisagra") expect(n).toBeLessThanOrEqual(10);
    }
  });

  it("subir de variante cambia al siguiente nivel de la familia", () => {
    const normal = plan({ pref: { nivel: 1, minutos: 15 } });
    const puente = normal.sesiones[0]?.ejercicios.find((x) => ej(x.ejercicioId).familia === "bisagra");
    if (puente) {
      const sube = plan({ pref: { nivel: 1, minutos: 15 }, subirVariante: [puente.ejercicioId] });
      const nuevo = sube.sesiones[0]?.ejercicios.find(
        (x) => ej(x.ejercicioId).familia === ej(puente.ejercicioId).familia,
      );
      expect(ej(nuevo?.ejercicioId ?? 0).nivel).toBeGreaterThan(ej(puente.ejercicioId).nivel);
    }
  });
});

describe("D · ajustes del día", () => {
  const sesion = () => plan({ pref: { minutos: 45 } }).sesiones[0] as SesionPlan;

  it("D1: 5 horas de sueño recortan la sesión pero dejan el bloque A con una serie menos", () => {
    const original = sesion();
    const { sesion: s, ajuste } = ajustarDia(original, { horasSueno: 5, animo: 3 }, CATALOGO);
    expect(ajuste).toEqual({ tipo: "solo_bloque_a", motivo: "poco_sueno" });
    expect(s.ejercicios.length).toBeGreaterThan(0);
    expect(s.ejercicios.every((x) => x.bloque === "A")).toBe(true);
    const a = original.ejercicios.filter((x) => x.bloque === "A");
    expect(s.ejercicios.map((x) => x.series)).toEqual(a.map((x) => Math.max(1, x.series - 1)));
  });

  it("ánimo 1 ofrece solo el bloque A", () => {
    const { sesion: s, ajuste } = ajustarDia(sesion(), { horasSueno: 8, animo: 1 }, CATALOGO);
    expect(ajuste.tipo).toBe("solo_bloque_a");
    expect(s.ejercicios.every((x) => x.bloque === "A")).toBe(true);
  });

  it("D4: dormir bien y sentirse con energía deja la sesión completa", () => {
    const original = sesion();
    const r = ajustarDia(original, { horasSueno: 7.5, animo: 5 }, CATALOGO);
    expect(r.ajuste.tipo).toBe("completa");
    expect(r.sesion).toEqual(original);
  });

  it("sin check-in la sesión queda completa", () => {
    expect(ajustarDia(sesion(), null, CATALOGO).ajuste.tipo).toBe("completa");
  });
});

describe("P · progresión doble", () => {
  it("P1: 3 series al tope con RIR 2 suben de variante", () => {
    expect(progresar(12, { reps: [12, 12, 12], rirReal: 2 })).toBe("subir_variante");
  });

  it("con RIR 0 se mantiene", () => {
    expect(progresar(12, { reps: [12, 12, 12], rirReal: 0 })).toBe("mantener");
  });

  it("sin llegar al tope pero con margen, sube repeticiones", () => {
    expect(progresar(12, { reps: [10, 9, 9], rirReal: 3 })).toBe("subir_reps");
  });

  it("sin series registradas no sube", () => {
    expect(progresar(12, { reps: [], rirReal: 3 })).toBe("subir_reps");
  });
});

describe("seguridad en cadena", () => {
  it("un perfil limitar_intensidad nunca recibe RIR menor a 2 ni más de 2 series", () => {
    for (const nivel of [1, 2, 3]) {
      for (const semana of ["2027-W01", "2027-W02", "2027-W03"]) {
        const p = plan({
          semana,
          seguridad: { tipo: "limitar_intensidad", motivo: "lesion_reciente" },
          pref: { nivel, minutos: 45, diasPorSemana: 5 },
        });
        for (const x of p.sesiones.flatMap((s) => s.ejercicios)) {
          expect(x.rir).toBeGreaterThanOrEqual(2);
          expect(x.series).toBeLessThanOrEqual(2);
        }
      }
    }
  });

  it("con hipertensión nunca recibe Respira ni aguantes largos marcados para presión alta", () => {
    const respira: Ejercicio = {
      ...ej(20),
      id: 99,
      codigo: "99",
      nombre: "Respira de prueba",
      patron: "respira",
      familia: "respira",
      bloque: "calentamiento",
      contraindicaciones: ["presion_alta", "embarazo"],
    };
    const catalogo = [...CATALOGO, respira];
    const conRespira = generarSemana({
      ...base,
      catalogo,
      preferencias: { ...base.preferencias, respira: true },
    });
    expect(conRespira.ok && conRespira.plan.sesiones.some((s) => s.tipo === "respira")).toBe(true);

    const hipertension = generarSemana({
      ...base,
      catalogo,
      seguridad: { tipo: "limitar_intensidad", motivo: "condicion_cardiometabolica" },
      preferencias: { ...base.preferencias, respira: true, minutos: 45 },
    });
    expect(hipertension.ok).toBe(true);
    if (hipertension.ok) {
      expect(hipertension.plan.sesiones.some((s) => s.tipo === "respira")).toBe(false);
      const usados = hipertension.plan.sesiones.flatMap((s) => s.ejercicios.map((x) => x.ejercicioId));
      for (const id of usados) {
        expect(porId.get(id)?.contraindicaciones.includes("presion_alta") ?? false).toBe(false);
      }
    }
  });

  it("S2 y S3 en cadena: sin rutina automática", () => {
    expect(generarSemana({ ...base, seguridad: { tipo: "consultar_profesional", motivo: "sintomas_con_esfuerzo" } }).ok).toBe(false);
    expect(generarSemana({ ...base, seguridad: { tipo: "solo_caminar", motivo: "embarazo_o_posparto" } }).ok).toBe(false);
  });
});

describe("validarSemana", () => {
  it("R7: avisa si a una sesión de fuerza le falta un patrón", () => {
    const sesion: SesionPlan = {
      dia: 1,
      tipo: "fuerza",
      ejercicios: [9, 10, 11].map((id) => ({
        ejercicioId: id,
        bloque: "A" as const,
        series: 2,
        repsMin: 8,
        repsMax: 10,
        unidad: "reps" as const,
        porLado: false,
        rir: 2,
      })),
    };
    const { avisos } = validarSemana([sesion], CATALOGO);
    expect(avisos.some((a) => a.includes("sentadilla"))).toBe(true);
  });
});
