export type DiaPlantilla = { dia: number; tipo: "fuerza" | "suave" };

/**
 * Paso 3: plantilla de la semana según los días (1 = lunes).
 * 2 días: cuerpo completo · 3: cuerpo completo alterno · 4 y 5: con días suaves.
 * Nunca dos días seguidos de fuerza de cuerpo completo: 48 h entre sesiones
 * fuertes del mismo grupo (estudio, sección 10, paso 7). Por eso con 5 días
 * hay 3 de fuerza y 2 suaves.
 */
export function elegirPlantilla(diasPorSemana: number): DiaPlantilla[] {
  const F = (dia: number): DiaPlantilla => ({ dia, tipo: "fuerza" });
  const S = (dia: number): DiaPlantilla => ({ dia, tipo: "suave" });
  switch (diasPorSemana) {
    case 2:
      return [F(1), F(4)];
    case 3:
      return [F(1), F(3), F(5)];
    case 4:
      return [F(1), F(3), F(5), S(6)];
    case 5:
      return [F(1), S(2), F(3), F(5), S(6)];
    default:
      throw new Error(`diasPorSemana fuera de rango (2 a 5): ${diasPorSemana}`);
  }
}
