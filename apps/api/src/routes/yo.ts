import { evaluarSeguridad, type ResultadoSeguridad } from "@higanbana/engine";
import { calcularEdad } from "@higanbana/shared";
import { Hono } from "hono";
import { leerConsentimientos } from "../datos/consentimientos";
import type { AppEnv } from "../tipos";

/** Estado de la cuenta: qué le falta a la usuaria para usar la app. */
export const yo = new Hono<AppEnv>().get("/", async (c) => {
  const { id, correo } = c.get("usuaria");
  const db = c.get("db");
  const [consentimientos, perfil, salud, pref] = await Promise.all([
    leerConsentimientos(db, id),
    db.from("perfiles").select("nombre, fecha_nacimiento, sexo, lugar").eq("id", id).maybeSingle(),
    db.from("perfil_seguridad").select("*").eq("usuario_id", id).maybeSingle(),
    db.from("preferencias").select("*").eq("usuario_id", id).maybeSingle(),
  ]);

  let seguridad: ResultadoSeguridad | null = null;
  if (perfil.data && salud.data) {
    seguridad = evaluarSeguridad({
      edad: calcularEdad(perfil.data.fecha_nacimiento),
      sintomasConEsfuerzo: salud.data.sintomas_con_esfuerzo,
      embarazoOPosparto: salud.data.embarazo_o_posparto,
      condicionCardiometabolica: salud.data.condicion_cardiometabolica,
      lesionReciente: salud.data.lesion_reciente,
      cirugiaUltimoAnio: salud.data.cirugia_ultimo_anio,
    });
  }

  return c.json({
    correo,
    consentimientos,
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
    cuestionarioCompleto: Boolean(perfil.data && salud.data && pref.data),
    seguridad,
  });
});
