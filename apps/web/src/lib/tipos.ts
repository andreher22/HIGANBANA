import type {
  EstadoConsentimientos,
  PasoPartida,
  PasoSemana,
} from "@higanbana/shared";

// Mismo formato que devuelve la API (apps/api/src/routes/yo.ts).
export type ResultadoSeguridad =
  | { tipo: "bloqueado"; motivo: "menor_de_edad" }
  | { tipo: "consultar_profesional"; motivo: "sintomas_con_esfuerzo" }
  | { tipo: "solo_caminar"; motivo: "embarazo_o_posparto" }
  | { tipo: "limitar_intensidad"; motivo: string }
  | { tipo: "ok" };

export type Yo = {
  correo: string | null;
  consentimientos: EstadoConsentimientos;
  perfil: { nombre: string; fechaNacimiento: string; sexo: string | null; lugar: string } | null;
  preferencias: (Omit<PasoSemana, "lugar"> & PasoPartida) | null;
  cuestionarioCompleto: boolean;
  seguridad: ResultadoSeguridad | null;
  zonasDolor: string[];
};
