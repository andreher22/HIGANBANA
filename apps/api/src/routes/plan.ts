import { fechaLocal, semanaISO } from "@higanbana/shared";
import { Hono } from "hono";
import { z } from "zod";
import { obtenerPlan } from "../servicios/plan";
import type { AppEnv } from "../tipos";
import { validarCuerpo } from "../validar";

const PedirPlanSchema = z.object({
  semana: z.string().regex(/^\d{4}-W\d{2}$/).optional(),
});

export const plan = new Hono<AppEnv>()
  // Plan guardado de la semana actual (o lo genera si no existe).
  .get("/semana", async (c) => {
    const semana = c.req.query("semana") ?? semanaISO(fechaLocal());
    if (!/^\d{4}-W\d{2}$/.test(semana)) return c.json({ error: "semana_invalida" }, 400);
    const r = await obtenerPlan(c.get("db"), c.get("usuaria").id, semana);
    if (!r.ok) return c.json(r, r.error === "sin_rutina" ? 409 : 422);
    return c.json(r);
  })
  // Genera (o vuelve a generar) el plan de la semana con el motor y lo guarda.
  .post("/semana", async (c) => {
    const v = await validarCuerpo(c, PedirPlanSchema);
    if (!v.ok) return v.respuesta;
    const semana = v.datos.semana ?? semanaISO(fechaLocal());
    const r = await obtenerPlan(c.get("db"), c.get("usuaria").id, semana, { regenerar: true });
    if (!r.ok) return c.json(r, r.error === "sin_rutina" ? 409 : 422);
    return c.json(r, 201);
  });
