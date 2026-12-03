# Fichas de ejercicio

Cada ejercicio de Higanbana tiene una ficha con el mismo formato, en palabras sencillas y
siempre con los mismos términos (ver [glosario](glosario.md)). El MVP no tiene imágenes:
el texto hace todo el trabajo.

**Fuentes:** formato de la sección 16 del *Estudio de entrenamiento por casos*; contenido
de la rutina personal de Andrea (sus tips y variantes). Lo marcado con **✱** es una
propuesta por validar. Cuando una ficha se valide, se le quita la ✱.

## Reglas para todas las fichas

- **Ritmo por defecto:** baja en 3, sube en 1. En puentes y patadas, pausa de 2 s arriba.
- **Señal para parar (todas):** dolor punzante o dolor en una articulación. Las agujetas son normales; el dolor punzante no.
- **Si hay fatiga:** primero baja una serie; si sigue, baja repeticiones o nivel.
- **Progresión:** una sola cosa a la vez, cada 2 o 3 semanas: más lento → pausa → a una pierna → banda o peso.
- **Principiantes:** 1 o 2 series las primeras 2 semanas; después 2 o 3. Máximo 2 ejercicios nuevos por sesión.
- **Rangos:** en casa, nunca más de 20 repeticiones; al llegar al tope, se sube de nivel.
- **Pregunta de control** después de la primera vez: "¿Dónde lo sentiste?". Si es en el lugar equivocado, la app muestra la corrección o baja un nivel.

## Plantilla

```markdown
### NN. Nombre en español
*Nombre en inglés* · Familia: x · Nivel: n · Lugar: casa/gym/ambos · Equipo: x · Bloque: A/B/C

- **Trabaja:** músculos
- **Dosis inicial:** series × repeticiones o segundos
- **Posición inicial:** 1 o 2 frases (pies, manos, mirada)
- **Movimiento:** 1. … 2. … 3. … (máximo 3 pasos)
- **Pistas:** 2 o 3 frases cortas
- **Dónde sentirlo:** en x, no en y
- **Errores comunes:** error → corrección (2)
- **Ritmo:** baja en 3, sube en 1
- **Más fácil / Más difícil:** niveles vecinos de su escala
- **Zonas que carga:** para excluirlo si hay dolor ahí
- **Contraindicaciones:** cuándo no ofrecerlo
- **Fuente:** de dónde sale el contenido
```

## Índice (primeras 20)

| # | Ejercicio | Familia | Bloque |
|---|-----------|---------|--------|
| 01 | Sentadilla sumo | Sentadilla | A |
| 02 | Sentadilla en pared | Sentadilla | B |
| 03 | Bisagra de cadera de pie | Bisagra | A |
| 04 | Bisagra de cadera de rodillas | Bisagra | B |
| 05 | Puente de glúteo | Puente | A |
| 06 | Marcha en puente | Puente | B |
| 07 | Zancada atrás | Zancada | A |
| 08 | Subida al escalón | Zancada | B |
| 09 | Lagartija con rodillas | Lagartija | A |
| 10 | Fondos en silla | Empuje | C |
| 11 | Remo a una mano en silla | Remo | A |
| 12 | Jalón boca abajo | Remo | A |
| 13 | Y-T-W boca abajo | Remo | C |
| 14 | Dead bug | Core anti-extensión | A |
| 15 | Plancha en antebrazos | Core anti-extensión | B |
| 16 | Bird dog | Core anti-rotación | B |
| 17 | Plancha lateral con rodilla | Core lateral | B |
| 18 | Patada en diagonal | Glúteo medio | C |
| 19 | Rodillas altas | Cardio | Calentamiento |
| 20 | Gato-vaca | Movilidad | Calentamiento |

Las 20 fichas están en [fichas-01-20.md](fichas-01-20.md).
El módulo de hipopresivos ("Respira") se documenta aparte cuando se implemente.

## Catálogo en la app

Las fichas se cargan en la app desde
[`packages/shared/src/catalogo/ejercicios.json`](../../packages/shared/src/catalogo/ejercicios.json):
el mismo texto de estas fichas (sin las ✱) más los códigos que usa el motor (patrón, equipo
obligatorio, zonas que carga, contraindicaciones e impacto). Todas van con
`"estado": "borrador"` hasta que Andrea las valide; la app muestra la etiqueta "Borrador".

Si cambias una ficha:
1. Cambia el texto aquí y en `ejercicios.json`.
2. Corre `pnpm seed:generar` (actualiza `supabase/seed.sql`).
3. `pnpm test` revisa que el JSON sea válido y que el seed esté al día.

Para quitar "borrador" a una ficha validada: `"estado": "validada"` en el JSON.
