import { fechaLocal, PreferenciasSchema, semanaISO } from "@higanbana/shared";
import { Hono } from "hono";
import { leerConsentimientos } from "../datos/consentimientos";
import { obtenerPlan } from "../servicios/plan";
import type { AppEnv } from "../tipos";
import { validarCuerpo } from "../validar";

const columnas: Record<string, string> = {
  objetivo: "objetivo",
  diasPorSemana: "dias_por_semana",
  minutos: "minutos",
  equipo: "equipo",
  nivel: "nivel",
  etapaSaltos: "etapa_saltos",
  respira: "respira",
};

/** Cambia preferencias. Si esta semana aún no entrena, el plan se vuelve a armar. */
export const preferencias = new Hono<AppEnv>().patch("/", async (c) => {
  const v = await validarCuerpo(c, PreferenciasSchema);
  if (!v.ok) return v.respuesta;
  const db = c.get("db");
  const { id } = c.get("usuaria");
  const { lugar, zonasDolor, ...resto } = v.datos;
  const cambios: Record<string, unknown> = { actualizado_en: new Date().toISOString() };
  for (const [k, valor] of Object.entries(resto)) {
    if (valor !== undefined && columnas[k]) cambios[columnas[k]] = valor;
  }
  const { data, error } = await db.from("preferencias").update(cambios).eq("usuario_id", id).select("usuario_id");
  if (error) throw error;
  if (!data?.length) return c.json({ error: "cuestionario_incompleto" }, 422);

  if (lugar) {
    const r = await db.from("perfiles").update({ lugar }).eq("id", id);
    if (r.error) throw r.error;
  }
  // Zonas con dolor = dato de salud: solo con consentimiento vigente (S5).
  if (zonasDolor) {
    if (!(await leerConsentimientos(db, id)).datosSalud) {
      return c.json({ error: "sin_consentimiento_salud" }, 403);
    }
    const r = await db
      .from("perfil_seguridad")
      .update({ zonas_dolor: zonasDolor, actualizado_en: new Date().toISOString() })
      .eq("usuario_id", id);
    if (r.error) throw r.error;
  }

  const semana = semanaISO(fechaLocal());
  const actual = await db.from("planes").select("id").eq("usuario_id", id).eq("semana", semana).maybeSingle();
  let replanificada = false;
  if (actual.data) {
    const hechas = await db.from("sesiones").select("id").eq("plan_id", actual.data.id).limit(1);
    if (!hechas.data?.length) {
      await obtenerPlan(db, id, semana, { regenerar: true });
      replanificada = true;
    }
  }
  return c.json({ ok: true, replanificada });
});
