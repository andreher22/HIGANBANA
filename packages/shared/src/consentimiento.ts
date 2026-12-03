import { z } from "zod";

/**
 * Versión del aviso de privacidad vigente (docs/aviso-de-privacidad.md).
 * Si cambia, la app vuelve a pedir que se acepte (plan, fase 5).
 */
export const VERSION_AVISO = "0.1";

export const TipoConsentimientoSchema = z.enum(["aviso_privacidad", "datos_salud"]);
export type TipoConsentimiento = z.infer<typeof TipoConsentimientoSchema>;

export const ConsentimientosInputSchema = z.object({
  // Sin aceptar el aviso no se puede usar la app.
  avisoPrivacidad: z.literal(true, { error: "Debes aceptar el aviso de privacidad" }),
  // Casilla aparte, sin marcar por defecto. Puede ser false.
  datosSalud: z.boolean(),
  version: z.literal(VERSION_AVISO, { error: "La versión del aviso cambió: vuelve a leerlo" }),
});
export type ConsentimientosInput = z.infer<typeof ConsentimientosInputSchema>;

export const EstadoConsentimientosSchema = z.object({
  avisoPrivacidad: z.boolean(),
  datosSalud: z.boolean(),
  version: z.string(),
});
export type EstadoConsentimientos = z.infer<typeof EstadoConsentimientosSchema>;
