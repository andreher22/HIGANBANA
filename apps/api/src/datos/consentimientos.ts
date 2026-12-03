import { VERSION_AVISO, type EstadoConsentimientos } from "@higanbana/shared";
import type { SupabaseClient } from "@supabase/supabase-js";

type Fila = { tipo: string; version_aviso: string; aceptado: boolean; creado_en: string };

/**
 * Estado vigente: cuenta la fila más reciente de cada tipo.
 * El aviso solo cuenta si se aceptó la versión actual.
 */
export async function leerConsentimientos(db: SupabaseClient, usuarioId: string): Promise<EstadoConsentimientos> {
  const { data, error } = await db
    .from("consentimientos")
    .select("tipo, version_aviso, aceptado, creado_en")
    .eq("usuario_id", usuarioId)
    .order("creado_en", { ascending: false })
    .order("id", { ascending: false });
  if (error) throw error;
  const filas = (data ?? []) as Fila[];
  const ultimo = (tipo: string) => filas.find((f) => f.tipo === tipo);
  const aviso = ultimo("aviso_privacidad");
  const salud = ultimo("datos_salud");
  return {
    avisoPrivacidad: Boolean(aviso?.aceptado && aviso.version_aviso === VERSION_AVISO),
    datosSalud: Boolean(salud?.aceptado),
    version: VERSION_AVISO,
  };
}
