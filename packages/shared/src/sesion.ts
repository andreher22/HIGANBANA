import { z } from "zod";
import { BloqueSchema } from "./plan";

// Registro de entrenamiento (plan técnico fases 2 a 5, fase 4).

/** "¿Qué tan difícil fue?" en lugar de pedir el RIR con números. */
export const DificultadSchema = z.enum(["facil", "bien", "dificil", "no_pude_mas"]);
export type Dificultad = z.infer<typeof DificultadSchema>;

export const IniciarSesionSchema = z.object({
  dia: z.number().int().min(1).max(7),
});

export const RegistrarSeriesSchema = z.object({
  ejercicioId: z.number().int().positive(),
  dificultad: DificultadSchema,
  series: z
    .array(
      z.object({
        numero: z.number().int().min(1).max(10),
        reps: z.number().int().min(0).max(100),
      }),
    )
    .min(1)
    .max(10),
});
export type RegistrarSeries = z.infer<typeof RegistrarSeriesSchema>;

export const ActualizarSesionSchema = z.object({
  bloquesHechos: z.array(BloqueSchema).max(4),
  terminada: z.boolean().optional(),
});
export type ActualizarSesion = z.infer<typeof ActualizarSesionSchema>;

/** D5: la usuaria marca dolor durante un ejercicio; se ofrece una alternativa y se registra. */
export const ReportarDolorSchema = z.object({
  ejercicioId: z.number().int().positive(),
  accion: z.enum(["version_facil", "saltar"]),
});
export type ReportarDolor = z.infer<typeof ReportarDolorSchema>;
