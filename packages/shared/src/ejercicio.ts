import { z } from "zod";

// Catálogo de ejercicios (fichas). Fuente: docs/fichas/fichas-01-20.md.
// El JSON del catálogo se valida con este esquema y se carga con supabase/seed.sql.

export const PatronSchema = z.enum([
  "sentadilla",
  "bisagra",
  "empuje",
  "jalon",
  "core",
  "gluteo_medio",
  "cardio",
  "movilidad",
  "respira",
]);
export type Patron = z.infer<typeof PatronSchema>;

/** Patrones que cada sesión de fuerza debe cubrir (bloque A). */
export const PATRONES_FUERZA = ["sentadilla", "bisagra", "empuje", "jalon", "core"] as const;

export const ZonaSchema = z.enum(["rodilla", "cadera", "espalda_baja", "hombro", "muneca", "tobillo"]);
export const ContraindicacionSchema = z.enum([
  "dolor_rodilla",
  "dolor_espalda_baja",
  "dolor_hombro",
  "dolor_muneca",
  "presion_alta",
  "embarazo",
]);
export type Contraindicacion = z.infer<typeof ContraindicacionSchema>;

export const EquipoSchema = z.enum(["tapete", "silla", "escalon", "mancuerna"]);

export const FichaSchema = z.object({
  posicion: z.string().min(1),
  pasos: z.array(z.string().min(1)).min(1).max(3),
  pistas: z.string(),
  dondeSentirlo: z.string(),
  errores: z.array(z.object({ error: z.string(), correccion: z.string() })),
  ritmo: z.string(),
  masFacil: z.string(),
  masDificil: z.string(),
});
export type Ficha = z.infer<typeof FichaSchema>;

export const DosisSchema = z
  .object({
    series: z.number().int().min(1).max(5),
    min: z.number().int().min(1),
    max: z.number().int().min(1),
    unidad: z.enum(["reps", "segundos"]),
    porLado: z.boolean(),
  })
  .refine((d) => d.max >= d.min, "max debe ser mayor o igual que min");
export type Dosis = z.infer<typeof DosisSchema>;

export const EjercicioSchema = z.object({
  id: z.number().int().positive(),
  codigo: z.string().regex(/^\d\d$/),
  nombre: z.string().min(1),
  nombreEn: z.string().min(1),
  familia: z.string().min(1),
  patron: PatronSchema,
  nivel: z.number().int().min(1).max(8),
  lugar: z.enum(["casa", "gym", "ambos"]),
  equipo: z.array(EquipoSchema),
  bloque: z.enum(["A", "B", "C", "calentamiento"]),
  musculos: z.array(z.string()),
  impacto: z.number().int().min(0).max(3),
  zonasQueCarga: z.array(ZonaSchema),
  contraindicaciones: z.array(ContraindicacionSchema),
  dosis: DosisSchema,
  ficha: FichaSchema,
  fuente: z.string().min(1),
  // "borrador": contenido con propuestas ✱ por validar (plan, fase 3)
  estado: z.enum(["borrador", "validada"]),
});
export type Ejercicio = z.infer<typeof EjercicioSchema>;

export const CatalogoSchema = z.array(EjercicioSchema).superRefine((lista, ctx) => {
  const ids = new Set<number>();
  for (const e of lista) {
    if (ids.has(e.id)) ctx.addIssue({ code: "custom", message: `id repetido: ${e.id}` });
    ids.add(e.id);
  }
});
