# 0003 · TypeScript estricto en todo

- **Estado:** Aceptada
- **Fecha:** 2026-11-19
- **Versión:** TypeScript 6.0.3 · ESLint 10.15.0 · typescript-eslint 8.73.0

## Contexto
CineExplorer se hizo en JavaScript. Aquí habrá datos de salud y reglas de seguridad.

## Decisión
TypeScript en los cuatro paquetes, con `strict` y `noUncheckedIndexedAccess` en `tsconfig.base.json`.

## Por qué
Atrapa errores antes de ejecutar y es un salto notable para el portafolio.

## Alternativas consideradas
- **JavaScript con JSDoc:** menos configuración, pero menos garantías.

## Consecuencias
Curva de aprendizaje inicial. Los tipos salen de los esquemas Zod para no escribirlos dos veces.

## Nota de versión (2026-11-19)
Se fija TypeScript en `~6.0.3` y no en 7.0: typescript-eslint 8.73 (la versión más reciente, incluida la canary) solo acepta TypeScript `<6.1.0`. Con TS 7 el lint quedaba fuera de soporte. Subir a TS 7 cuando typescript-eslint lo soporte.
