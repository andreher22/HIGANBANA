/**
 * Sentry opcional en la web (solo con VITE_SENTRY_DSN).
 * Sin datos personales ni de salud: sin cuerpo de peticiones, sin usuaria,
 * sin migas de navegación (decisión 0011).
 */
export async function iniciarSentry() {
  const dsn = import.meta.env.VITE_SENTRY_DSN;
  if (!dsn) return;
  // Se carga solo si hay DSN, para no sumar peso a la app.
  const Sentry = await import("@sentry/react");
  Sentry.init({
    dsn,
    environment: import.meta.env.MODE,
    tracesSampleRate: 0,
    beforeSend(evento) {
      if (evento.request) {
        delete evento.request.data;
        delete evento.request.cookies;
        delete evento.request.headers;
      }
      delete evento.user;
      return evento;
    },
    beforeBreadcrumb: () => null,
  });
}
