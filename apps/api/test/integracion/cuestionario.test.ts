import { VERSION_AVISO } from "@higanbana/shared";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { crearApp } from "../../src/app";
import { borrarUsuaria, CLAVE_PUBLICA, CLAVE_SECRETA, crearUsuaria, URL_SUPABASE, type UsuariaPrueba } from "./ayuda";

// Fase 2: consentimiento, cuestionario y prueba S5 contra Supabase local.
const app = crearApp({
  WEB_ORIGIN: "http://localhost:5173",
  SUPABASE_URL: URL_SUPABASE(),
  SUPABASE_PUBLISHABLE_KEY: CLAVE_PUBLICA(),
  SUPABASE_SECRET_KEY: CLAVE_SECRETA(),
});

const cuestionario = {
  tu: { nombre: "Ana", fechaNacimiento: "1999-04-12", sexo: "mujer" },
  seguridad: {
    sintomasConEsfuerzo: false,
    embarazoOPosparto: false,
    condicionCardiometabolica: false,
    lesionReciente: false,
    cirugiaUltimoAnio: false,
  },
  semana: { objetivo: "empezar", lugar: "casa", diasPorSemana: 3, minutos: 30, equipo: ["tapete"] },
  partida: { nivel: 1, etapaSaltos: 0, respira: false },
};

function pedir(u: UsuariaPrueba, metodo: string, ruta: string, cuerpo?: unknown) {
  return app.request(`/api${ruta}`, {
    method: metodo,
    headers: { Authorization: `Bearer ${u.token}`, "Content-Type": "application/json" },
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
  });
}

let conSalud: UsuariaPrueba;
let sinSalud: UsuariaPrueba;
let otra: UsuariaPrueba;

beforeAll(async () => {
  [conSalud, sinSalud, otra] = await Promise.all([
    crearUsuaria("con-salud"),
    crearUsuaria("sin-salud"),
    crearUsuaria("otra"),
  ]);
});

afterAll(async () => {
  await Promise.all([conSalud, sinSalud, otra].map(borrarUsuaria));
});

describe("sesión", () => {
  it("un token falso da 401", async () => {
    const res = await app.request("/api/yo", { headers: { Authorization: "Bearer falso" } });
    expect(res.status).toBe(401);
  });
});

describe("consentimientos", () => {
  it("sin aceptar el aviso responde 400", async () => {
    const res = await pedir(conSalud, "POST", "/consentimientos", {
      avisoPrivacidad: false,
      datosSalud: true,
      version: VERSION_AVISO,
    });
    expect(res.status).toBe(400);
  });

  it("guarda las dos casillas", async () => {
    const res = await pedir(conSalud, "POST", "/consentimientos", {
      avisoPrivacidad: true,
      datosSalud: true,
      version: VERSION_AVISO,
    });
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ avisoPrivacidad: true, datosSalud: true, version: VERSION_AVISO });
  });
});

describe("cuestionario", () => {
  it("S5: sin consentimiento de datos de salud responde 403 y no guarda nada sensible", async () => {
    await pedir(sinSalud, "POST", "/consentimientos", {
      avisoPrivacidad: true,
      datosSalud: false,
      version: VERSION_AVISO,
    });
    const res = await pedir(sinSalud, "POST", "/cuestionario", cuestionario);
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: "sin_consentimiento_salud" });
    const { data } = await sinSalud.cliente.from("perfil_seguridad").select("*");
    expect(data).toEqual([]);
  });

  it("si falta un paso responde 400 con el campo que falta", async () => {
    const { seguridad: _sin, ...incompleto } = cuestionario;
    const res = await pedir(conSalud, "POST", "/cuestionario", incompleto);
    expect(res.status).toBe(400);
    const cuerpo = await res.json();
    expect(cuerpo.error).toBe("validacion");
    expect(cuerpo.campos[0].campo).toBe("seguridad");
  });

  it("S1: una persona menor de 18 recibe 403 y no se guarda su perfil", async () => {
    const hoy = new Date();
    const hace17 = `${hoy.getUTCFullYear() - 17}-01-01`;
    const res = await pedir(conSalud, "POST", "/cuestionario", {
      ...cuestionario,
      tu: { ...cuestionario.tu, fechaNacimiento: hace17 },
    });
    expect(res.status).toBe(403);
    const { data } = await conSalud.cliente.from("perfiles").select("*");
    expect(data).toEqual([]);
  });

  it("con consentimiento guarda las respuestas y /yo queda completo", async () => {
    const res = await pedir(conSalud, "POST", "/cuestionario", cuestionario);
    expect(res.status).toBe(201);
    expect((await res.json()).seguridad).toEqual({ tipo: "ok" });

    const yo = await (await pedir(conSalud, "GET", "/yo")).json();
    expect(yo.cuestionarioCompleto).toBe(true);
    expect(yo.preferencias).toMatchObject({ diasPorSemana: 3, minutos: 30, equipo: ["tapete"] });
  });

  it("RLS: una usuaria no puede leer el perfil_seguridad de otra", async () => {
    const { data } = await otra.cliente
      .from("perfil_seguridad")
      .select("*")
      .eq("usuario_id", conSalud.id);
    expect(data).toEqual([]);
  });

  it("POST /plan/semana genera y guarda una semana con el motor", async () => {
    const res = await pedir(conSalud, "POST", "/plan/semana", { semana: "2027-W04" });
    expect(res.status).toBe(201);
    const cuerpo = await res.json();
    expect(cuerpo.plan.semana).toBe("2027-W04");
    expect(cuerpo.plan.sesiones).toHaveLength(3);
    const { data } = await conSalud.cliente.from("planes").select("semana").eq("usuario_id", conSalud.id);
    expect(data).toEqual([{ semana: "2027-W04" }]);
  });

  it("GET /plan/semana devuelve el mismo plan guardado", async () => {
    const a = await (await pedir(conSalud, "GET", "/plan/semana?semana=2027-W04")).json();
    const b = await (await pedir(conSalud, "POST", "/plan/semana", { semana: "2027-W04" })).json();
    expect(a.plan).toEqual(b.plan);
  });

  it("RLS: otra usuaria no ve los planes ajenos", async () => {
    const { data } = await otra.cliente.from("planes").select("*").eq("usuario_id", conSalud.id);
    expect(data).toEqual([]);
  });

  it("sin cuestionario no hay plan (422)", async () => {
    const res = await pedir(otra, "POST", "/plan/semana", {});
    expect(res.status).toBe(422);
  });

  it("retirar el consentimiento de salud borra los datos de salud", async () => {
    const res = await pedir(conSalud, "DELETE", "/consentimientos/datos-salud");
    expect(res.status).toBe(200);
    expect((await res.json()).datosSalud).toBe(false);
    const { data } = await conSalud.cliente.from("perfil_seguridad").select("*");
    expect(data).toEqual([]);
  });
});
