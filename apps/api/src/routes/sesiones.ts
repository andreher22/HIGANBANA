import { progresar, RIR_POR_DIFICULTAD } from "@higanbana/engine";
import {
  ActualizarSesionSchema,
  aTextoFecha,
  fechaLocal,
  IniciarSesionSchema,
  RegistrarSeriesSchema,
  ReportarDolorSchema,
  semanaISO,
} from "@higanbana/shared";
import { Hono } from "hono";
import { leerCatalogo } from "../datos/catalogo";
import { obtenerPlan } from "../servicios/plan";
import type { AppEnv } from "../tipos";
import { validarCuerpo } from "../validar";

export const sesiones = new Hono<AppEnv>()
  // Empieza (o retoma) la sesión de un día de la semana actual.
  .post("/", async (c) => {
    const v = await validarCuerpo(c, IniciarSesionSchema);
    if (!v.ok) return v.respuesta;
    const db = c.get("db");
    const { id } = c.get("usuaria");
    const r = await obtenerPlan(db, id, semanaISO(fechaLocal()));
    if (!r.ok) return c.json(r, r.error === "sin_rutina" ? 409 : 422);
    if (!r.plan.sesiones.some((s) => s.dia === v.datos.dia)) {
      return c.json({ error: "dia_sin_sesion" }, 400);
    }
    const { data, error } = await db
      .from("sesiones")
      .upsert(
        { usuario_id: id, plan_id: r.id, dia: v.datos.dia, fecha: aTextoFecha(fechaLocal()) },
        { onConflict: "plan_id,dia", ignoreDuplicates: false },
      )
      .select("id, bloques_hechos, terminada_en")
      .single();
    if (error) throw error;
    return c.json(
      { id: data.id, bloquesHechos: data.bloques_hechos, terminada: Boolean(data.terminada_en) },
      201,
    );
  })
  // Registra las series de un ejercicio. Se puede reenviar (reintento): no duplica.
  .post("/:id/series", async (c) => {
    const sesionId = Number(c.req.param("id"));
    if (!Number.isInteger(sesionId)) return c.json({ error: "id_invalido" }, 400);
    const v = await validarCuerpo(c, RegistrarSeriesSchema);
    if (!v.ok) return v.respuesta;
    const db = c.get("db");
    const { id } = c.get("usuaria");

    // Con RLS, la sesión de otra usuaria no es visible: se responde 403.
    const sesion = await db.from("sesiones").select("id").eq("id", sesionId).maybeSingle();
    if (sesion.error) throw sesion.error;
    if (!sesion.data) return c.json({ error: "sesion_ajena_o_inexistente" }, 403);

    const rir = RIR_POR_DIFICULTAD[v.datos.dificultad];
    const { error } = await db.from("series_registradas").upsert(
      v.datos.series.map((s) => ({
        sesion_id: sesionId,
        usuario_id: id,
        ejercicio_id: v.datos.ejercicioId,
        numero: s.numero,
        reps: s.reps,
        rir,
      })),
      { onConflict: "sesion_id,ejercicio_id,numero" },
    );
    if (error) throw error;

    const ej = (await leerCatalogo(db)).find((e) => e.id === v.datos.ejercicioId);
    const decision = progresar(ej?.dosis.max ?? 12, { reps: v.datos.series.map((s) => s.reps), rirReal: rir });
    return c.json({ guardadas: v.datos.series.length, decision }, 201);
  })
  // D5: dolor durante un ejercicio. Se registra; la web ofrece la versión fácil o saltarlo,
  // y el motor no vuelve a ofrecer ese ejercicio en las próximas 2 semanas.
  .post("/:id/dolor", async (c) => {
    const sesionId = Number(c.req.param("id"));
    if (!Number.isInteger(sesionId)) return c.json({ error: "id_invalido" }, 400);
    const v = await validarCuerpo(c, ReportarDolorSchema);
    if (!v.ok) return v.respuesta;
    const db = c.get("db");
    const { id } = c.get("usuaria");
    const sesion = await db.from("sesiones").select("id").eq("id", sesionId).maybeSingle();
    if (sesion.error) throw sesion.error;
    if (!sesion.data) return c.json({ error: "sesion_ajena_o_inexistente" }, 403);
    const { error } = await db.from("dolor_reportado").insert({
      usuario_id: id,
      sesion_id: sesionId,
      ejercicio_id: v.datos.ejercicioId,
      accion: v.datos.accion,
    });
    if (error) throw error;
    return c.json({ registrado: true }, 201);
  })
  // Marca bloques hechos. Con el bloque A ya cuenta el día.
  .patch("/:id", async (c) => {
    const sesionId = Number(c.req.param("id"));
    if (!Number.isInteger(sesionId)) return c.json({ error: "id_invalido" }, 400);
    const v = await validarCuerpo(c, ActualizarSesionSchema);
    if (!v.ok) return v.respuesta;
    const db = c.get("db");
    const cambios: Record<string, unknown> = { bloques_hechos: [...new Set(v.datos.bloquesHechos)] };
    if (v.datos.terminada) cambios.terminada_en = new Date().toISOString();
    const { data, error } = await db
      .from("sesiones")
      .update(cambios)
      .eq("id", sesionId)
      .select("id, bloques_hechos, terminada_en")
      .maybeSingle();
    if (error) throw error;
    if (!data) return c.json({ error: "sesion_ajena_o_inexistente" }, 403);
    return c.json({ id: data.id, bloquesHechos: data.bloques_hechos, terminada: Boolean(data.terminada_en) });
  });
