import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import { limitarEscrituras } from "../src/limite";
import type { AppEnv } from "../src/tipos";

function app(maximo: number) {
  const a = new Hono<AppEnv>();
  a.use("*", async (c, next) => {
    c.set("usuaria", { id: c.req.header("x-usuaria") ?? "u1", correo: null });
    await next();
  });
  a.use("*", limitarEscrituras({ maximo }));
  a.post("/", (c) => c.json({ ok: true }));
  a.get("/", (c) => c.json({ ok: true }));
  return a;
}

describe("límite de peticiones de escritura", () => {
  it("después del máximo responde 429 con Retry-After", async () => {
    const a = app(3);
    for (let i = 0; i < 3; i++) expect((await a.request("/", { method: "POST" })).status).toBe(200);
    const r = await a.request("/", { method: "POST" });
    expect(r.status).toBe(429);
    expect(Number(r.headers.get("Retry-After"))).toBeGreaterThan(0);
  });

  it("las lecturas no cuentan", async () => {
    const a = app(1);
    for (let i = 0; i < 5; i++) expect((await a.request("/")).status).toBe(200);
  });

  it("cada usuaria tiene su propia cuenta", async () => {
    const a = app(1);
    expect((await a.request("/", { method: "POST", headers: { "x-usuaria": "a" } })).status).toBe(200);
    expect((await a.request("/", { method: "POST", headers: { "x-usuaria": "b" } })).status).toBe(200);
    expect((await a.request("/", { method: "POST", headers: { "x-usuaria": "a" } })).status).toBe(429);
  });
});
