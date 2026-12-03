import * as Sentry from "@sentry/node";

/**
 * Sentry es opcional: solo se activa si existe SENTRY_DSN.
 * Nunca se envían datos de salud ni personales (decisión 0011): se quitan el
 * cuerpo de la petición, cookies, cabeceras y datos de la usuaria.
 */
export function iniciarSentry(dsn: string | undefined, entorno: string) {
  if (!dsn) return;
  Sentry.init({
    dsn,
    environment: entorno,
    // v11: no envía datos personales por defecto; además se limpian abajo.
    tracesSampleRate: 0,
    beforeSend(evento) {
      if (evento.request) {
        delete evento.request.data;
        delete evento.request.cookies;
        delete evento.request.headers;
        delete evento.request.query_string;
      }
      delete evento.user;
      return evento;
    },
    beforeBreadcrumb: () => null,
  });
}

export function reportarError(err: unknown) {
  Sentry.captureException(err);
}
