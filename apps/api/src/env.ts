import { z } from "zod";

// Variables que la API necesita para arrancar. Sin valores de respaldo para
// secretos (lección de CineExplorer): si falta una, la API no arranca.
export const EnvSchema = z.object({
  SUPABASE_URL: z.url(),
  SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
  // Solo para borrar cuentas (derecho de cancelación). Nunca llega a la web.
  SUPABASE_SECRET_KEY: z.string().min(1),
  // Orígenes de la web separados por coma (CORS). Ej.: http://localhost:5173
  WEB_ORIGIN: z.string().min(1),
  SENTRY_DSN: z.url().optional(),
  PORT: z.coerce.number().int().positive().default(8787),
});

export type Env = z.infer<typeof EnvSchema>;

export function leerEnv(fuente: Record<string, string | undefined> = process.env): Env {
  // Una variable vacía (SENTRY_DSN=) cuenta como no definida.
  const limpias = Object.fromEntries(Object.entries(fuente).filter(([, v]) => v !== ""));
  const r = EnvSchema.safeParse(limpias);
  if (!r.success) {
    const faltan = r.error.issues.map((i) => `- ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`Variables de entorno inválidas o faltantes:\n${faltan}`);
  }
  return r.data;
}
