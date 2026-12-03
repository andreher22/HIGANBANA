import { VERSION_AVISO } from "@higanbana/shared";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { crearApp } from "../../src/app";
import {
  borrarUsuaria,
  CLAVE_PUBLICA,
  CLAVE_SECRETA,
  clienteAdmin,
  crearUsuaria,
  URL_SUPABASE,
  type UsuariaPrueba,
} from "./ayuda";

// Fase 4: hoy, check-in, sesiones, series, progreso, exportar y borrar cuenta.
const app = crearApp({
  WEB_ORIGIN: "http://localhost:5173",
  SUPABASE_URL: URL_SUPABASE(),
  SUPABASE_PUBLISHABLE_KEY: CLAVE_PUBLICA(),
  SUPABASE_SECRET_KEY: CLAVE_SECRETA(),
});

function pedir(u: UsuariaPrueba, metodo: string, ruta: string, cuerpo?: unknown) {
  return app.request(`/api${ruta}`, {
    method: metodo,
    headers: { Authorization: `Bearer ${u.token}`, "Content-Type": "application/json" },
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
  });
}

async function prepararUsuaria(prefijo: string) {
  const u = await crearUsuaria(prefijo);
  await pedir(u, "POST", "/consentimientos", { avisoPrivacidad: true, datosSalud: true, version: VERSION_AVISO });
  const r = await pedir(u, "POST", "/cuestionario", {
    tu: { nombre: prefijo, fechaNacimiento: "1998-06-01" },
    seguridad: {
      sintomasConEsfuerzo: false,
      embarazoOPosparto: false,
      condicionCardiometabolica: false,
      lesionReciente: false,
      cirugiaUltimoAnio: false,
    },
    semana: { objetivo: "empezar", lugar: "casa", diasPorSemana: 3, minutos: 15, equipo: ["tapete"] },
    partida: { nivel: 1, etapaSaltos: 0, respira: false },
  });
  expect(r.status).toBe(201);
  return u;
}

let ana: UsuariaPrueba;
let bea: UsuariaPrueba;
let sesionAna: number;
let primerDia: number;
let ejercicioA: number;

beforeAll(async () => {
  [ana, bea] = await Promise.all([prepararUsuaria("ana"), prepararUsuaria("bea")]);
});

afterAll(async () => {
  await Promise.all([ana, bea].map(borrarUsuaria));
});

describe("hoy y check-in", () => {
  it("GET /hoy devuelve el plan de la semana y la sesión del día (o descanso)", async () => {
    const res = await pedir(ana, "GET", "/hoy");
    expect(res.status).toBe(200);
    const h = await res.json();
    expect(h.plan.sesiones).toHaveLength(3);
    primerDia = h.plan.sesiones[0].dia;
    ejercicioA = h.plan.sesiones[0].ejercicios[0].ejercicioId;
  });

  it("D1 en la API: con 5 horas de sueño la sesión de hoy queda solo en bloque A", async () => {
    const res = await pedir(ana, "POST", "/checkins", { horasSueno: 5, animo: 3 });
    expect(res.status).toBe(201);
    const h = await (await pedir(ana, "GET", "/hoy")).json();
    expect(h.checkin).toEqual({ horasSueno: 5, animo: 3 });
    if (h.sesion) {
      expect(h.ajuste).toEqual({ tipo: "solo_bloque_a", motivo: "poco_sueno" });
      expect(h.sesion.ejercicios.every((x: { bloque: string }) => x.bloque === "A")).toBe(true);
    }
  });

  it("check-in inválido responde 400", async () => {
    const res = await pedir(ana, "POST", "/checkins", { horasSueno: 30, animo: 9 });
    expect(res.status).toBe(400);
  });
});

describe("sesiones y series", () => {
  it("empieza una sesión del plan (repetirla no la duplica)", async () => {
    const a = await (await pedir(ana, "POST", "/sesiones", { dia: primerDia })).json();
    const b = await (await pedir(ana, "POST", "/sesiones", { dia: primerDia })).json();
    expect(a.id).toBe(b.id);
    sesionAna = a.id;
  });

  it("registra series y el reintento no duplica", async () => {
    const cuerpo = { ejercicioId: ejercicioA, dificultad: "bien", series: [{ numero: 1, reps: 10 }, { numero: 2, reps: 9 }] };
    expect((await pedir(ana, "POST", `/sesiones/${sesionAna}/series`, cuerpo)).status).toBe(201);
    expect((await pedir(ana, "POST", `/sesiones/${sesionAna}/series`, cuerpo)).status).toBe(201);
    const { data } = await ana.cliente.from("series_registradas").select("numero, reps, rir").eq("sesion_id", sesionAna);
    expect(data).toHaveLength(2);
    expect(data?.every((s) => s.rir === 2)).toBe(true); // "bien" = RIR 2
  });

  it("no se pueden registrar series en la sesión de otra usuaria (403)", async () => {
    const res = await pedir(bea, "POST", `/sesiones/${sesionAna}/series`, {
      ejercicioId: ejercicioA,
      dificultad: "facil",
      series: [{ numero: 3, reps: 5 }],
    });
    expect(res.status).toBe(403);
  });

  it("D5: reporta dolor en un ejercicio de su sesión (y no en la de otra: 403)", async () => {
    const propio = await pedir(ana, "POST", `/sesiones/${sesionAna}/dolor`, { ejercicioId: ejercicioA, accion: "saltar" });
    expect(propio.status).toBe(201);
    const ajeno = await pedir(bea, "POST", `/sesiones/${sesionAna}/dolor`, { ejercicioId: ejercicioA, accion: "saltar" });
    expect(ajeno.status).toBe(403);
  });

  it("D5: la semana siguiente ya no incluye el ejercicio con dolor", async () => {
    const res = await pedir(ana, "POST", "/plan/semana", { semana: "2030-W10" });
    const { plan } = await res.json();
    const ids = plan.sesiones.flatMap((s: { ejercicios: { ejercicioId: number }[] }) => s.ejercicios.map((x) => x.ejercicioId));
    expect(ids).not.toContain(ejercicioA);
  });

  it("tampoco se puede marcar como hecha la sesión de otra usuaria (403)", async () => {
    const res = await pedir(bea, "PATCH", `/sesiones/${sesionAna}`, { bloquesHechos: ["A"] });
    expect(res.status).toBe(403);
  });

  it("RLS: aunque lo intente directo en la base, no puede insertar series en una sesión ajena", async () => {
    const { error } = await bea.cliente.from("series_registradas").insert({
      sesion_id: sesionAna,
      usuario_id: bea.id,
      ejercicio_id: ejercicioA,
      numero: 9,
      reps: 1,
    });
    expect(error).not.toBeNull();
  });

  it("con el bloque A hecho, Progreso cuenta 1 día", async () => {
    const res = await pedir(ana, "PATCH", `/sesiones/${sesionAna}`, { bloquesHechos: ["A"], terminada: true });
    expect(res.status).toBe(200);
    const p = await (await pedir(ana, "GET", "/progreso")).json();
    expect(p.totalDias).toBe(1);
    expect(p.semanas[0].dias).toBe(1);
  });
});

describe("preferencias", () => {
  it("guarda lugar, equipo y zonas con dolor; con dolor de rodilla el plan ya no la carga", async () => {
    const res = await pedir(bea, "PATCH", "/preferencias", {
      lugar: "gym",
      equipo: ["tapete", "banda", "cuerda"],
      zonasDolor: ["rodilla"],
    });
    expect(res.status).toBe(200);
    const yo = await (await pedir(bea, "GET", "/yo")).json();
    expect(yo.perfil.lugar).toBe("gym");
    expect(yo.zonasDolor).toEqual(["rodilla"]);
    expect(yo.preferencias.equipo).toEqual(["tapete", "banda", "cuerda"]);
    const { plan } = await (await pedir(bea, "POST", "/plan/semana", { semana: "2030-W11" })).json();
    const { data } = await bea.cliente.from("ejercicios").select("id, zonas_que_carga");
    const cargaRodilla = new Set((data ?? []).filter((e) => e.zonas_que_carga.includes("rodilla")).map((e) => Number(e.id)));
    for (const s of plan.sesiones) for (const x of s.ejercicios) expect(cargaRodilla.has(x.ejercicioId)).toBe(false);
  });

  it("cambiar preferencias responde ok", async () => {
    const res = await pedir(bea, "PATCH", "/preferencias", { minutos: 30 });
    expect(res.status).toBe(200);
    const yo = await (await pedir(bea, "GET", "/yo")).json();
    expect(yo.preferencias.minutos).toBe(30);
  });
});

describe("derechos de acceso y cancelación", () => {
  it("exportar devuelve un JSON con todos los datos de la usuaria", async () => {
    const res = await pedir(ana, "GET", "/cuenta/exportar");
    expect(res.status).toBe(200);
    const d = await res.json();
    expect(d.cuenta.id).toBe(ana.id);
    expect(d.perfil.nombre).toBe("ana");
    for (const t of ["consentimientos", "perfil_seguridad", "preferencias", "checkins", "planes", "sesiones", "series_registradas", "dolor_reportado"]) {
      expect(Array.isArray(d[t])).toBe(true);
      expect(d[t].length).toBeGreaterThan(0);
    }
  });

  it("borrar cuenta elimina todo en cascada", async () => {
    const res = await pedir(ana, "DELETE", "/cuenta");
    expect(res.status).toBe(204);
    const admin = clienteAdmin();
    for (const t of ["perfiles", "consentimientos", "perfil_seguridad", "preferencias", "checkins", "planes", "sesiones", "series_registradas", "dolor_reportado"]) {
      const col = t === "perfiles" ? "id" : "usuario_id";
      const { data } = await admin.from(t).select("*").eq(col, ana.id);
      expect(data, t).toEqual([]);
    }
  });
});
