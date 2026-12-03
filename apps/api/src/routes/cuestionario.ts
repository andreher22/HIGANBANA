import { evaluarSeguridad } from "@higanbana/engine";
import { calcularEdad, CuestionarioSchema } from "@higanbana/shared";
import { Hono } from "hono";
import { leerConsentimientos } from "../datos/consentimientos";
import type { AppEnv } from "../tipos";
import { validarCuerpo } from "../validar";

export const cuestionario = new Hono<AppEnv>().post("/", async (c) => {
  const v = await validarCuerpo(c, CuestionarioSchema);
  if (!v.ok) return v.respuesta;
  const { tu, seguridad, semana, partida } = v.datos;
  const { id } = c.get("usuaria");
  const db = c.get("db");

  // S5: sin consentimiento de datos de salud no se guarda ningún dato sensible.
  const cons = await leerConsentimientos(db, id);
  if (!cons.avisoPrivacidad) return c.json({ error: "sin_aviso_privacidad" }, 403);
  if (!cons.datosSalud) return c.json({ error: "sin_consentimiento_salud" }, 403);

  // S1: menores de 18 no pueden usar la app; no se guarda nada.
  const edad = calcularEdad(tu.fechaNacimiento);
  const resultado = evaluarSeguridad({ edad, ...seguridad });
  if (resultado.tipo === "bloqueado") return c.json({ error: "menor_de_edad" }, 403);

  const perfil = await db.from("perfiles").upsert({
    id,
    nombre: tu.nombre,
    fecha_nacimiento: tu.fechaNacimiento,
    sexo: tu.sexo ?? null,
    lugar: semana.lugar,
  });
  if (perfil.error) throw perfil.error;

  const salud = await db.from("perfil_seguridad").upsert({
    usuario_id: id,
    sintomas_con_esfuerzo: seguridad.sintomasConEsfuerzo,
    embarazo_o_posparto: seguridad.embarazoOPosparto,
    condicion_cardiometabolica: seguridad.condicionCardiometabolica,
    lesion_reciente: seguridad.lesionReciente,
    cirugia_ultimo_anio: seguridad.cirugiaUltimoAnio,
    zonas_dolor: seguridad.zonasDolor,
    actualizado_en: new Date().toISOString(),
  });
  if (salud.error) throw salud.error;

  const pref = await db.from("preferencias").upsert({
    usuario_id: id,
    objetivo: semana.objetivo,
    dias_por_semana: semana.diasPorSemana,
    minutos: semana.minutos,
    equipo: semana.equipo,
    nivel: partida.nivel,
    etapa_saltos: partida.etapaSaltos,
    respira: partida.respira,
    actualizado_en: new Date().toISOString(),
  });
  if (pref.error) throw pref.error;

  return c.json({ seguridad: resultado }, 201);
});
