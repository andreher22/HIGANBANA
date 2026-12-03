# Changelog

Cambios importantes de cada versión de Higanbana.
Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/);
versiones con [SemVer](https://semver.org/lang/es/). Las versiones `0.x` son previas al lanzamiento público.

## [1.0.0] - 2026-12-03 · Primer deploy (fases 1 a 5)

### Agregado
- **Base técnica:** monorepo pnpm (web, API, motor y esquemas), TypeScript estricto, ESLint, Vitest y CI en GitHub Actions.
- **Cuentas y consentimiento:** registro con verificación de correo, regla de 18 años, aviso de privacidad versionado y consentimiento expreso y aparte para datos de salud; retirarlo borra esos datos.
- **Cuestionario de inicio** en 4 pasos, validado con el mismo esquema Zod en la web y en la API.
- **Motor de reglas:** filtro de seguridad (S1 a S5), catálogo filtrado, plantilla semanal, bloques A, B y C, dosis, validación semanal, ajuste diario por sueño y ánimo, y progresión doble, con semilla fija.
- **Catálogo de casa:** las 20 fichas (en borrador, por validar) cargadas desde un JSON validado.
- **Pantallas:** Hoy (con check-in), Sesión ficha por ficha (con temporizador y "¿qué tan difícil fue?"), Semana, Progreso y Perfil.
- **Derechos ARCO en la app:** descargar mis datos y borrar mi cuenta (en cascada).
- **Base de datos:** migraciones 0001 a 0004 con RLS en todas las tablas.
- **Calidad:** pruebas del motor (R, D, P y seguridad en cadena), pruebas de RLS y API contra Supabase local, y Playwright de punta a punta.
- **Seguridad:** límite de escrituras por usuaria en la API, cabeceras seguras y Sentry opcional sin datos de salud.
- **Identidad de Itzel:** logo del lirio, paleta y tipografía Cascadia Code.
- Términos de uso y guía del deploy (`docs/deploy.md`).
- **Ajustes del estudio de entrenamiento:** pregunta de lugar (casa, gym o ambos; gym "próximamente"), más equipo en casa (banda, mancuernas, cuerda), zonas con dolor con sustitución de ejercicios y sin saltos si duele rodilla o tobillo, botón "Me duele" en la sesión (D5), regresión tras dos sesiones bajo el mínimo (P3) y ajuste por sueño acumulado (D2). Migración 0005.

### Pendiente (no bloquea esta versión)
- Completar el aviso de privacidad (responsable, domicilio, correo, regiones) y una revisión legal.
- Validar las fichas (✱) y escribir las 2 de hipopresivos (Respira).
- Desbloquear GitHub Actions (facturación de la cuenta) y hacer el deploy siguiendo `docs/deploy.md`.

## [0.1.0] - 2026-11-19 · Fase 0: planeación

### Agregado
- Repositorio con flujo Git Flow (`main` ← `develop` ← ramas por issue), plantilla de Pull Request y tablero ABCD en GitHub Projects.
- Licencia MIT para el código; marca y contenido con derechos reservados.
- Documento de requisitos con prioridades ABCD y las decisiones sobre las 6 dudas del estudio.
- 12 notas de decisión técnica (ADR).
- Modelo de datos completo con sensibilidad, fase y políticas RLS por tabla.
- Borrador del aviso de privacidad (LFPDPPP 2025).
- Acuerdos de trabajo con Itzel.
- Plantilla de ficha, glosario y primeras 20 fichas de ejercicio (con propuestas ✱ por validar).

### Pendiente
- Logo y paleta de colores (Itzel).
- Validar las propuestas ✱ de las fichas.
- Revisión legal del aviso de privacidad antes del lanzamiento.

[1.0.0]: https://github.com/andreher22/HIGANBANA/releases/tag/v1.0.0
[0.1.0]: https://github.com/andreher22/HIGANBANA/releases/tag/v0.1.0
