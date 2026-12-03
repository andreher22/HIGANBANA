import type { SemanaPlan, SesionPlan } from "@higanbana/shared";

export type Ajuste = (
  | { tipo: "completa" }
  | { tipo: "solo_bloque_a"; motivo: "poco_sueno" | "animo_bajo" }
) & { suenoAcumulado?: boolean };

export type RespuestaHoy = {
  fecha: string;
  semana: string;
  dia: number;
  planId: number;
  plan: SemanaPlan;
  sesion: SesionPlan | null;
  ajuste: Ajuste | null;
  checkin: { horasSueno: number; animo: number } | null;
  registro: { id: number; bloquesHechos: string[]; terminada: boolean } | null;
  siguienteDia: number | null;
  suenoAcumulado: boolean;
};
