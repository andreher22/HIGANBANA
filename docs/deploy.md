# Checklist del primer deploy (v1.0.0)

Plan técnico fases 2 a 5, fase 5. Sigue el orden. Lo marcado con 🔑 se hace en tus cuentas
(Supabase, Vercel, Sentry, GitHub): el código ya está listo para eso.

> **Nunca** pegues claves en el repo, en un issue ni en un chat. Solo van en Vercel y en tus
> archivos `.env` locales (que están en `.gitignore`).

## 0. Antes de empezar

- [ ] 🔑 **Desbloquear GitHub Actions.** Hoy el CI no arranca por un bloqueo de facturación de
      la cuenta (`github.com/settings/billing`). El repo es público, así que Actions es gratis.
      Después: en cualquier PR → *Re-run jobs*.
- [ ] Fusionar en `develop`, en orden, los PR de las fases 1 a 5. Con el CI en verde, crear
      `release/v1.0.0` y su PR a `main`.
- [ ] Completar el aviso de privacidad (`docs/aviso-de-privacidad.md`): responsable, domicilio,
      correo de privacidad, plazos y regiones de Supabase y Vercel. Si cambia algo de fondo,
      subir `VERSION_AVISO` en `packages/shared/src/consentimiento.ts`: la app vuelve a pedir que
      lo acepten.
- [ ] Si puedes, que alguien de derecho lea el aviso y los términos una vez (no es asesoría legal).

## 1. Supabase de producción 🔑

Un proyecto **separado** del de pruebas.

1. En supabase.com → *New project*. Anota la **región** en el aviso de privacidad y en la
   decisión 0008.
2. En tu computadora, conecta el repo y aplica las migraciones 0001 a 0004:
   ```bash
   pnpm exec supabase login
   pnpm exec supabase link --project-ref <id-del-proyecto>
   pnpm exec supabase db push --remote --include-seed   # migraciones + catálogo (seed.sql)
   ```
3. *Authentication → URL Configuration*:
   - **Site URL:** la URL de producción de la web (ej. `https://higanbana.vercel.app`).
   - **Redirect URLs:** esa misma URL con `/**`, y la de las vistas previas de Vercel
     (`https://*-<tu-usuario>.vercel.app/**`).
4. *Authentication → Providers → Email*: confirmación de correo **activada** y contraseña de 8 o
   más caracteres (igual que en local).
5. **Correos (SMTP propio).** El servidor de correo que trae Supabase es solo para pruebas:
   según su documentación, solo entrega a correos del equipo del proyecto y con un límite muy
   bajo por hora. Revisa la página *Auth → SMTP* de la documentación de Supabase el día que lo
   configures. Para que tus testers puedan confirmar su cuenta necesitas uno propio. Dos
   caminos:
   - **Para la beta, sin dominio:** una cuenta de Gmail con verificación en dos pasos y una
     "contraseña de aplicación". En Supabase: *Authentication → Emails → SMTP Settings* con
     host `smtp.gmail.com`, puerto `587`, usuario = el correo y contraseña = la de
     aplicación. Gmail tiene un límite diario de envíos; para una beta alcanza.
   - **Para el lanzamiento público:** un dominio propio y un proveedor de correo
     transaccional (por ejemplo Resend o Brevo, que tienen plan gratuito). Revisa sus límites
     y precios el día que lo contrates.
   - Cambia también el texto de los correos (*Email Templates*) a español.
6. *Advisors → Security Advisor*: debe salir **sin tablas sin RLS**.
7. Activa las **alertas de uso** del proyecto.

## 2. Vercel: dos proyectos desde el mismo repo 🔑

### Web (`apps/web`)
- *Root Directory:* `apps/web` · *Framework:* Vite (lo detecta solo) · `vercel.json` ya incluye
  la reescritura para las rutas de la app.
- Variables (Production y Preview):

| Variable | Valor |
|---|---|
| `VITE_SUPABASE_URL` | URL del proyecto de Supabase |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | clave **publishable** (pública) |
| `VITE_API_URL` | URL del proyecto de la API (sin `/api` al final) |
| `VITE_SENTRY_DSN` | opcional |

### API (`apps/api`)
- *Root Directory:* `apps/api`. Hono se despliega sin configuración: Vercel usa el
  `export default app` de `src/index.ts` (guía oficial de Hono y de Vercel, consultada el
  2026-12-03).
- Variables:

| Variable | Valor |
|---|---|
| `SUPABASE_URL` | URL del proyecto de Supabase |
| `SUPABASE_PUBLISHABLE_KEY` | clave publishable |
| `SUPABASE_SECRET_KEY` | clave **secreta**: solo aquí, nunca en la web |
| `WEB_ORIGIN` | URL de la web (varias separadas por coma) |
| `SENTRY_DSN` | opcional |

- **Por verificar en la primera vista previa:** la API importa `packages/shared` y
  `packages/engine` como TypeScript del monorepo, y la guía de Vercel no dice si los compila.
  Abre `https://<api>/api/health`: si responde `{ "ok": true }`, quedó. Si falla al importar
  esos paquetes, el plan B es empaquetar la API con esbuild antes de desplegar (se hace en un
  PR aparte).
- En los dos proyectos: activa el **límite de gasto** (*Settings → Billing → Spend Management*).

## 3. Sentry (opcional) 🔑

- Plan gratuito, un proyecto para la web (React) y otro para la API (Node).
- Copia los DSN a `VITE_SENTRY_DSN` y `SENTRY_DSN`. Sin DSN, Sentry no se activa.
- El código ya quita el cuerpo de las peticiones, cookies, cabeceras, datos de usuaria y migas
  de navegación: **no se envían datos de salud**.
- Prueba: provoca un error en una vista previa y confirma que llega sin datos personales.

## 4. Revisión final

- [ ] CI en verde en `main`, incluido Playwright.
- [ ] Dominio o subdominio conectado (ej. `higanbana.vercel.app`).
- [ ] Prueba en tu celular: registro → correo → aviso → cuestionario → una sesión → Progreso.
- [ ] Logo y paleta de Itzel aplicados (ya están) y validados por ella en la vista previa,
      incluidos los tonos claros derivados para texto (`tokens.css`).
- [ ] 3 personas de confianza la prueban y anotas lo que les costó.
- [ ] Etiqueta `v1.0.0` en GitHub con su línea en `CHANGELOG.md`.

## Pendientes conocidos (no bloquean el deploy)

- **Gym:** el cuestionario ya pregunta casa, gym o ambos y lo guarda; las rutinas siguen
  siendo de casa con el aviso "las rutinas de gym llegan pronto". Falta escribir las fichas
  de gym (backlog, prioridad B).
- **P3 (regresión):** se tomó "no llegar al mínimo" como "alguna serie por debajo del
  mínimo" en las dos últimas sesiones. ✱ Por validar.

- **Fichas:** las 20 están en borrador (✱ por validar). Las 2 de hipopresivos (módulo Respira)
  no están escritas porque no hay fuente con la técnica: el motor ya soporta Respira y lo
  activará cuando existan.
- **Límite de peticiones:** 30 escrituras por minuto por usuaria, contado por instancia (en
  memoria). Si hiciera falta un límite global, moverlo a una tabla o a un servicio externo.
- **Tamaño de la web:** ~200 kB comprimidos en un solo archivo. Optimización futura: cargar las
  pantallas por partes.
- **OpenAPI/Swagger** (decisión 0006): pendiente; las rutas ya usan los esquemas de
  `packages/shared`.
