import { z } from "zod";

// Respuestas de la parte 1 del cuestionario (estudio, sección 7) más la edad.
// Es lo único que necesita el filtro de seguridad del motor.
export const PerfilSeguridadSchema = z.object({
  edad: z.number().int().min(0).max(120),
  sintomasConEsfuerzo: z.boolean(), // dolor de pecho, mareo, falta de aire, desmayo
  embarazoOPosparto: z.boolean(), // embarazo o parto en los últimos 6 meses
  condicionCardiometabolica: z.boolean(), // corazón, presión alta, diabetes, riñón
  lesionReciente: z.boolean(),
  cirugiaUltimoAnio: z.boolean(),
});

export type PerfilSeguridad = z.infer<typeof PerfilSeguridadSchema>;

/** Edad cumplida a una fecha dada (por defecto, hoy). Fechas en formato AAAA-MM-DD. */
export function calcularEdad(fechaNacimiento: string, hoy: Date = new Date()): number {
  const [a, m, d] = fechaNacimiento.split("-").map(Number);
  if (!a || !m || !d) throw new Error(`Fecha inválida: ${fechaNacimiento}`);
  let edad = hoy.getUTCFullYear() - a;
  const mesHoy = hoy.getUTCMonth() + 1;
  if (mesHoy < m || (mesHoy === m && hoy.getUTCDate() < d)) edad -= 1;
  return edad;
}
