import { describe, expect, it } from "vitest";
import { evaluarSeguridad, puedeGenerarRutina } from "../src/seguridad";

// Cada caso es una fila de la sección 13 del estudio (A. Seguridad).
// S5 (consentimiento) no es del motor: se prueba en la API.
const sana = {
  edad: 25,
  sintomasConEsfuerzo: false,
  embarazoOPosparto: false,
  condicionCardiometabolica: false,
  lesionReciente: false,
  cirugiaUltimoAnio: false,
};

describe("filtro de seguridad", () => {
  it("S1: una persona de 17 años no puede registrarse", () => {
    expect(evaluarSeguridad({ ...sana, edad: 17 }).tipo).toBe("bloqueado");
  });

  it("S1: con 18 años cumplidos sí puede", () => {
    expect(evaluarSeguridad({ ...sana, edad: 18 }).tipo).toBe("ok");
  });

  it("S2: dolor de pecho al esfuerzo pide consultar antes y no genera rutina", () => {
    const r = evaluarSeguridad({ ...sana, edad: 24, sintomasConEsfuerzo: true });
    expect(r.tipo).toBe("consultar_profesional");
    expect(puedeGenerarRutina(r)).toBe(false);
  });

  it("S3: embarazo no genera rutina automática", () => {
    const r = evaluarSeguridad({ ...sana, edad: 26, embarazoOPosparto: true });
    expect(r.tipo).toBe("solo_caminar");
    expect(puedeGenerarRutina(r)).toBe(false);
  });

  it("S4: presión alta limita la intensidad", () => {
    const r = evaluarSeguridad({ ...sana, edad: 40, condicionCardiometabolica: true });
    expect(r).toEqual({ tipo: "limitar_intensidad", motivo: "condicion_cardiometabolica" });
    expect(puedeGenerarRutina(r)).toBe(true);
  });

  it("lesión o cirugía reciente limitan la intensidad", () => {
    expect(evaluarSeguridad({ ...sana, lesionReciente: true }).tipo).toBe("limitar_intensidad");
    expect(evaluarSeguridad({ ...sana, cirugiaUltimoAnio: true }).tipo).toBe(
      "limitar_intensidad",
    );
  });

  it("los síntomas ganan aunque también haya embarazo", () => {
    const r = evaluarSeguridad({ ...sana, sintomasConEsfuerzo: true, embarazoOPosparto: true });
    expect(r.tipo).toBe("consultar_profesional");
  });

  it("la edad gana a todo lo demás", () => {
    const r = evaluarSeguridad({ ...sana, edad: 16, sintomasConEsfuerzo: true });
    expect(r.tipo).toBe("bloqueado");
  });

  it("un perfil sano puede empezar", () => {
    expect(evaluarSeguridad(sana).tipo).toBe("ok");
  });
});
