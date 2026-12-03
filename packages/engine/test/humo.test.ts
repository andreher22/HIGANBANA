import { describe, expect, it } from "vitest";
import { VERSION_REGLAS } from "../src/index";

// Prueba de humo: solo comprueba que Vitest y TypeScript funcionan.
// Las pruebas reales del motor (S1–S4) llegan en el issue #22.
describe("motor", () => {
  it("expone la versión de las reglas", () => {
    expect(VERSION_REGLAS).toMatch(/^\d+\.\d+\.\d+$/);
  });
});
