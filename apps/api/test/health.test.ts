import { describe, expect, it } from "vitest";
import { crearApp } from "../src/app";
import { leerEnv } from "../src/env";

const app = crearApp({
  WEB_ORIGIN: "http://localhost:5173",
  SUPABASE_URL: "http://127.0.0.1:54321",
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_prueba",
  SUPABASE_SECRET_KEY: "sb_secret_prueba",
});

describe("GET /api/health", () => {
  it("responde ok", async () => {
    const res = await app.request("/api/health");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, servicio: "higanbana-api" });
  });

  it("una ruta que no existe da 404 en JSON", async () => {
    const res = await app.request("/api/no-existe");
    expect(res.status).toBe(404);
  });
});

describe("variables de entorno", () => {
  const completas = {
    SUPABASE_URL: "http://127.0.0.1:54321",
    SUPABASE_PUBLISHABLE_KEY: "sb_publishable_x",
    SUPABASE_SECRET_KEY: "sb_secret_x",
    WEB_ORIGIN: "http://localhost:5173",
  };

  it("arranca con las variables completas", () => {
    expect(leerEnv(completas).PORT).toBe(8787);
  });

  it("no arranca si falta una variable", () => {
    const { SUPABASE_PUBLISHABLE_KEY: _omitida, ...incompletas } = completas;
    expect(() => leerEnv(incompletas)).toThrow(/SUPABASE_PUBLISHABLE_KEY/);
  });

  it("una variable opcional vacía cuenta como no definida", () => {
    expect(leerEnv({ ...completas, SENTRY_DSN: "" }).SENTRY_DSN).toBeUndefined();
  });

  it("no acepta una URL inválida", () => {
    expect(() => leerEnv({ ...completas, SUPABASE_URL: "no-es-url" })).toThrow(/SUPABASE_URL/);
  });
});

describe("rutas privadas", () => {
  it("sin token responden 401", async () => {
    const res = await app.request("/api/yo");
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "sin_sesion" });
  });
});
