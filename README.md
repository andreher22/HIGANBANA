# Higanbana

Free, mobile-first fitness web app for beginners training at home or at the gym.

App fitness gratuita para principiantes. Rutinas por bloques ABCD: si solo tienes 15 minutos, haces el bloque A y el día cuenta.

> **v1.0.0 en preparación** · Ver [CHANGELOG](CHANGELOG.md) y la [guía del deploy](docs/deploy.md).

## Qué hace

1. Te registras (18+), aceptas el aviso y das tu consentimiento para datos de salud.
2. Contestas un cuestionario de 4 pasos: tú, seguridad, tu semana y tu punto de partida.
3. El motor de reglas arma tu semana en casa por bloques: **A** (indispensable, unos 15 min), **B** y **C**.
4. Cada día haces un check-in de sueño y ánimo; si dormiste poco, la sesión se recorta y el bloque A se queda.
5. Entrenas ficha por ficha, registras tus repeticiones y ves tu progreso sin báscula.

## Stack

React + Vite · Hono · Supabase (Postgres, Auth, RLS) · Zod · Vitest · TypeScript estricto · pnpm workspaces · GitHub Actions · Vercel.
Por qué cada uno: [decisiones técnicas](docs/decisiones/README.md).

## Estructura del monorepo

```
higanbana/
├── apps/
│   ├── web/          React + Vite: lo que ve la usuaria (features/, components/, lib/, styles/tokens.css)
│   └── api/          Hono: verificación de sesión, reglas de negocio y escritura de datos
├── packages/
│   ├── shared/       Esquemas Zod y tipos que usan la web, la API y el motor
│   └── engine/       Motor de reglas en TypeScript puro (seguridad, rutina, ajustes, progresión)
├── supabase/
│   ├── migrations/   SQL de tablas y políticas RLS, en orden (0001 a 0004)
│   └── seed.sql      Catálogo de ejercicios (generado: pnpm seed:generar)
├── e2e/              Pruebas de Playwright
├── scripts/          Utilidades de desarrollo (env:local)
└── docs/             Requisitos, modelo de datos, decisiones, fichas, aviso de privacidad
```

Regla de oro: **el motor no sabe nada de la base de datos ni de la web**. Recibe un perfil y devuelve una decisión, por eso se prueba sin servicios externos.

## Correr el proyecto en local

**Requisitos:** Node 22 (ver `.nvmrc`), pnpm 12 (`corepack enable`) y Docker Desktop encendido (para Supabase local).

> En Windows, clona el repo **fuera de OneDrive** (por ejemplo en `C:\dev`): pnpm no puede crear sus enlaces dentro de carpetas sincronizadas.

```bash
git clone https://github.com/andreher22/HIGANBANA.git
cd HIGANBANA
pnpm install

pnpm db:start     # Supabase local en Docker (la primera vez descarga imágenes, tarda)
pnpm env:local    # crea apps/api/.env y apps/web/.env.local con las claves locales
pnpm dev          # web en http://localhost:5173 y API en http://localhost:8787
```

| Servicio | URL local |
|---|---|
| Web | http://localhost:5173 |
| API | http://localhost:8787/api/health |
| Supabase Studio (ver tablas) | http://127.0.0.1:54323 |
| Correos de prueba (Mailpit) | http://127.0.0.1:54324 |

Para apagar Supabase: `pnpm db:stop`. Para borrar la base local y volver a aplicar migraciones y catálogo: `pnpm db:reset`.

Las variables de entorno están documentadas en `apps/api/.env.example` y `apps/web/.env.example`. Los archivos `.env` reales **nunca** se suben.

## Pruebas

```bash
pnpm lint               # ESLint
pnpm typecheck          # TypeScript en todos los paquetes
pnpm test               # Vitest: motor, esquemas y API (sin base de datos)
pnpm test:integracion   # RLS y API contra Supabase local (requiere pnpm db:start)
pnpm test:e2e           # Playwright: flujo completo en un celular simulado
```

> En computadoras lentas, `pnpm db:reset` puede terminar con un aviso de *health check* de
> Storage aunque las migraciones sí se aplicaron. La app no usa Storage.

El CI de GitHub Actions corre lint, tipos, pruebas y build en cada Pull Request.

## Motor de reglas

```mermaid
flowchart LR
  P[Perfil y preferencias] --> S{evaluarSeguridad}
  S -- bloqueado / consultar / embarazo --> X[Sin rutina automática]
  S -- ok / limitar --> F[filtrarCatalogo]
  F --> T[elegirPlantilla] --> H[llenarHuecos] --> B[armarBloques] --> D[dosificar] --> V[validarSemana]
  V --> W[(Semana guardada)]
  W --> A[ajustarDia con el check-in] --> Ses[Sesión de hoy]
  Ses --> G[progresar] --> W
```

## Documentación

| Documento | Qué tiene |
|---|---|
| [Guía del deploy](docs/deploy.md) | Checklist para publicar la v1.0.0 |
| [Requisitos](docs/REQUISITOS.md) | Qué hace la app, prioridades ABCD y decisiones |
| [Modelo de datos](docs/modelo-de-datos.md) | Tablas, datos sensibles y políticas RLS |
| [Decisiones técnicas](docs/decisiones/README.md) | Por qué elegimos cada tecnología |
| [Fichas de ejercicio](docs/fichas/README.md) | Plantilla, glosario y primeras 20 fichas |
| [Aviso de privacidad](docs/aviso-de-privacidad.md) | Borrador |
| [Acuerdos de trabajo](docs/ACUERDOS-DE-TRABAJO.md) | Cómo trabajamos Andrea e Itzel |

## Créditos

- **Desarrollo:** [Andrea](https://github.com/andreher22).
- **Marca e identidad visual** (logo del lirio, paleta y tipografía): [Itzel](https://github.com/ItzelGalvanContreras).

## Licencia

- **Código:** [MIT](LICENSE). Puedes usarlo, modificarlo y compartirlo dando crédito.
- **Marca e identidad visual** (nombre, logo, paleta e ilustraciones de Higanbana), diseñadas por [Itzel](https://github.com/ItzelGalvanContreras): todos los derechos reservados.
- **Contenido** (fichas de ejercicios, rutinas y textos de la app): todos los derechos reservados. Cada rutina indica su fuente.

Higanbana no sustituye la consulta con un profesional de la salud.
