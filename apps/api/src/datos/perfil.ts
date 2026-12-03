import { evaluarSeguridad, type ResultadoSeguridad } from "@higanbana/engine";
import { calcularEdad, type EquipoCasa, type ZonaDolor } from "@higanbana/shared";
import type { SupabaseClient } from "@supabase/supabase-js";

export type Preferencias = {
  objetivo: string;
  diasPorSemana: number;
  minutos: 15 | 30 | 45;
  equipo: EquipoCasa[];
  nivel: number;
  etapaSaltos: number;
  respira: boolean;
};

export type DatosPerfil = {
  perfil: { nombre: string; fechaNacimiento: string; sexo: string | null; lugar: string } | null;
  preferencias: Preferencias | null;
  seguridad: ResultadoSeguridad | null;
  /** Zonas con dolor actual (dato de salud). */
  zonasDolor: ZonaDolor[];
};

/** Perfil, preferencias y resultado del filtro de seguridad de la usuaria. */
export async function leerPerfil(db: SupabaseClient, id: string): Promise<DatosPerfil> {
  const [perfil, salud, pref] = await Promise.all([
    db.from("perfiles").select("nombre, fecha_nacimiento, sexo, lugar").eq("id", id).maybeSingle(),
    db.from("perfil_seguridad").select("*").eq("usuario_id", id).maybeSingle(),
    db.from("preferencias").select("*").eq("usuario_id", id).maybeSingle(),
  ]);
  for (const r of [perfil, salud, pref]) if (r.error) throw r.error;

  const seguridad =
    perfil.data && salud.data
      ? evaluarSeguridad({
          edad: calcularEdad(perfil.data.fecha_nacimiento),
          sintomasConEsfuerzo: salud.data.sintomas_con_esfuerzo,
          embarazoOPosparto: salud.data.embarazo_o_posparto,
          condicionCardiometabolica: salud.data.condicion_cardiometabolica,
          lesionReciente: salud.data.lesion_reciente,
          cirugiaUltimoAnio: salud.data.cirugia_ultimo_anio,
        })
      : null;

  return {
    perfil: perfil.data
      ? {
          nombre: perfil.data.nombre,
          fechaNacimiento: perfil.data.fecha_nacimiento,
          sexo: perfil.data.sexo,
          lugar: perfil.data.lugar,
        }
      : null,
    preferencias: pref.data
      ? {
          objetivo: pref.data.objetivo,
          diasPorSemana: pref.data.dias_por_semana,
          minutos: pref.data.minutos,
          equipo: pref.data.equipo,
          nivel: pref.data.nivel,
          etapaSaltos: pref.data.etapa_saltos,
          respira: pref.data.respira,
        }
      : null,
    seguridad,
    zonasDolor: (salud.data?.zonas_dolor ?? []) as ZonaDolor[],
  };
}
