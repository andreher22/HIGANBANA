import { z } from "zod";

// Tipos centrales del plan (plan técnico fases 2 a 5, fase 3).
export const BloqueSchema = z.enum(["A", "B", "C", "D"]);
export type Bloque = z.infer<typeof BloqueSchema>;

export const EjercicioPlanSchema = z.object({
  ejercicioId: z.number().int(),
  bloque: BloqueSchema,
  series: z.number().int().min(1).max(5),
  repsMin: z.number().int().min(1),
  repsMax: z.number().int().min(1),
  unidad: z.enum(["reps", "segundos"]),
  porLado: z.boolean(),
  rir: z.number().int().min(0).max(4), // repeticiones en reserva
});
export type EjercicioPlan = z.infer<typeof EjercicioPlanSchema>;

export const SesionPlanSchema = z.object({
  dia: z.number().int().min(1).max(7), // 1 = lunes
  tipo: z.enum(["fuerza", "suave", "respira"]),
  ejercicios: z.array(EjercicioPlanSchema).min(1),
});
export type SesionPlan = z.infer<typeof SesionPlanSchema>;

export const SemanaPlanSchema = z.object({
  semana: z.string().regex(/^\d{4}-W\d{2}$/), // "2027-W04"
  versionReglas: z.string(),
  sesiones: z.array(SesionPlanSchema),
});
export type SemanaPlan = z.infer<typeof SemanaPlanSchema>;

export const CheckinSchema = z.object({
  horasSueno: z.number().min(0).max(14).multipleOf(0.5),
  animo: z.number().int().min(1).max(5),
});
export type Checkin = z.infer<typeof CheckinSchema>;

/** Semana ISO 8601 de una fecha, ej. "2027-W04" (lunes a domingo). */
export function semanaISO(fecha: Date): string {
  const d = new Date(Date.UTC(fecha.getUTCFullYear(), fecha.getUTCMonth(), fecha.getUTCDate()));
  const dia = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dia); // jueves de esa semana
  const inicioAnio = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const semana = Math.ceil(((d.getTime() - inicioAnio.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(semana).padStart(2, "0")}`;
}

/** Día de la semana ISO: 1 = lunes … 7 = domingo. */
export function diaISO(fecha: Date): number {
  return fecha.getUTCDay() || 7;
}

/** Zona horaria de las usuarias (México). La semana y el "hoy" se calculan aquí. */
export const ZONA_HORARIA = "America/Mexico_City";

/** La fecha de hoy en la zona horaria dada, como Date a medianoche UTC (AAAA-MM-DD). */
export function fechaLocal(ahora: Date = new Date(), zona: string = ZONA_HORARIA): Date {
  const ymd = new Intl.DateTimeFormat("en-CA", {
    timeZone: zona,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(ahora);
  return new Date(`${ymd}T00:00:00Z`);
}

/** "AAAA-MM-DD" de una fecha a medianoche UTC. */
export const aTextoFecha = (d: Date) => d.toISOString().slice(0, 10);
