import { z } from "zod";

// Cuestionario de inicio en 4 pasos (plan técnico fases 2 a 5, fase 2).
// El mismo esquema valida en la web y en la API.

const fechaISO = z.iso.date({ error: "Escribe una fecha válida (AAAA-MM-DD)" });

export const SexoSchema = z.enum(["mujer", "hombre", "prefiero_no_decir"]);
export const ObjetivoSchema = z.enum(["empezar", "fuerza", "resistencia", "bienestar"]);
export const EquipoCasaSchema = z.enum(["tapete", "silla", "escalon"]);
export type EquipoCasa = z.infer<typeof EquipoCasaSchema>;

/** Paso 1 · Tú */
export const PasoTuSchema = z.object({
  nombre: z.string().trim().min(1, "Escribe tu nombre").max(80),
  fechaNacimiento: fechaISO,
  sexo: SexoSchema.optional(),
});

/** Paso 2 · Seguridad (datos de salud: requieren consentimiento) */
export const PasoSeguridadSchema = z.object({
  sintomasConEsfuerzo: z.boolean(),
  embarazoOPosparto: z.boolean(),
  condicionCardiometabolica: z.boolean(),
  lesionReciente: z.boolean(),
  cirugiaUltimoAnio: z.boolean(),
});

/** Paso 3 · Tu semana (v1.0: solo casa) */
export const PasoSemanaSchema = z.object({
  objetivo: ObjetivoSchema,
  lugar: z.literal("casa"),
  diasPorSemana: z.number().int().min(2).max(5),
  minutos: z.union([z.literal(15), z.literal(30), z.literal(45)]),
  equipo: z.array(EquipoCasaSchema).default([]),
});

/** Paso 4 · Tu punto de partida */
export const PasoPartidaSchema = z.object({
  nivel: z.number().int().min(1).max(3),
  etapaSaltos: z.number().int().min(0).max(3),
  respira: z.boolean(),
});

export const CuestionarioSchema = z.object({
  tu: PasoTuSchema,
  seguridad: PasoSeguridadSchema,
  semana: PasoSemanaSchema,
  partida: PasoPartidaSchema,
});

export type PasoTu = z.infer<typeof PasoTuSchema>;
export type PasoSeguridad = z.infer<typeof PasoSeguridadSchema>;
export type PasoSemana = z.infer<typeof PasoSemanaSchema>;
export type PasoPartida = z.infer<typeof PasoPartidaSchema>;
export type Cuestionario = z.infer<typeof CuestionarioSchema>;
export type CuestionarioEntrada = z.input<typeof CuestionarioSchema>;

/** Preferencias editables desde Perfil (PATCH /api/preferencias). */
export const PreferenciasSchema = PasoSemanaSchema.omit({ lugar: true })
  .extend(PasoPartidaSchema.shape)
  .partial();
export type PreferenciasCambio = z.infer<typeof PreferenciasSchema>;
