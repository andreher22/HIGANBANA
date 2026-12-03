import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { borrarUsuaria, crearUsuaria, type UsuariaPrueba } from "./ayuda";

// Issue #24: una usuaria no puede leer ni escribir datos de otra.
let a: UsuariaPrueba;
let b: UsuariaPrueba;

beforeAll(async () => {
  a = await crearUsuaria("a");
  b = await crearUsuaria("b");
  const perfilB = await b.cliente
    .from("perfiles")
    .insert({ id: b.id, nombre: "B", fecha_nacimiento: "1999-05-10" });
  expect(perfilB.error).toBeNull();
  const consB = await b.cliente
    .from("consentimientos")
    .insert({ usuario_id: b.id, tipo: "aviso_privacidad", version_aviso: "prueba", aceptado: true });
  expect(consB.error).toBeNull();
});

afterAll(async () => {
  await borrarUsuaria(a);
  await borrarUsuaria(b);
});

describe("RLS · perfiles", () => {
  it("la usuaria B sí ve su propio perfil", async () => {
    const { data } = await b.cliente.from("perfiles").select("*").eq("id", b.id);
    expect(data).toHaveLength(1);
  });

  it("la usuaria A no puede leer el perfil de B", async () => {
    const { data, error } = await a.cliente.from("perfiles").select("*").eq("id", b.id);
    expect(error).toBeNull();
    expect(data).toEqual([]);
  });

  it("la usuaria A no puede crear un perfil a nombre de B", async () => {
    const { error } = await a.cliente
      .from("perfiles")
      .insert({ id: b.id, nombre: "intrusa", fecha_nacimiento: "2000-01-01" });
    expect(error).not.toBeNull();
  });

  it("la usuaria A no puede modificar el perfil de B", async () => {
    await a.cliente.from("perfiles").update({ nombre: "cambiado" }).eq("id", b.id);
    const { data } = await b.cliente.from("perfiles").select("nombre").eq("id", b.id).single();
    expect(data?.nombre).toBe("B");
  });
});

describe("RLS · consentimientos", () => {
  it("la usuaria A no ve los consentimientos de B", async () => {
    const { data } = await a.cliente.from("consentimientos").select("*").eq("usuario_id", b.id);
    expect(data).toEqual([]);
  });

  it("la usuaria A no puede registrar un consentimiento a nombre de B", async () => {
    const { error } = await a.cliente
      .from("consentimientos")
      .insert({ usuario_id: b.id, tipo: "datos_salud", version_aviso: "x", aceptado: true });
    expect(error).not.toBeNull();
  });

  it("un consentimiento no se puede editar ni borrar (es historial)", async () => {
    await b.cliente.from("consentimientos").update({ aceptado: false }).eq("usuario_id", b.id);
    await b.cliente.from("consentimientos").delete().eq("usuario_id", b.id);
    const { data } = await b.cliente.from("consentimientos").select("aceptado").eq("usuario_id", b.id);
    expect(data).toEqual([{ aceptado: true }]);
  });
});

describe("RLS · catálogo de ejercicios", () => {
  it("nadie puede escribir en ejercicios desde la app", async () => {
    const { error } = await a.cliente.from("ejercicios").insert({
      nombre: "inventado",
      familia: "x",
      nivel: 1,
      lugar: "casa",
      ficha: {},
      fuente: "x",
    });
    expect(error).not.toBeNull();
  });
});
