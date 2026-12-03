import type { Context } from "hono";
import type { z } from "zod";

// Las dos ramas declaran las mismas propiedades (con `never` en la que no aplica) para que
// el tipo se entienda igual con y sin modo estricto: Vercel compila sin nuestro tsconfig.
type Resultado<T> =
  | { ok: true; datos: T; respuesta?: never }
  | { ok: false; datos?: never; respuesta: Response };

/**
 * Lee el cuerpo JSON y lo valida con un esquema de packages/shared.
 * Si falla, responde 400 con la lista de campos que faltan o están mal.
 */
export async function validarCuerpo<S extends z.ZodType>(
  c: Context,
  esquema: S,
): Promise<Resultado<z.output<S>>> {
  let cuerpo: unknown;
  try {
    cuerpo = await c.req.json();
  } catch {
    return { ok: false, respuesta: c.json({ error: "json_invalido" }, 400) };
  }
  const r = esquema.safeParse(cuerpo);
  if (!r.success) {
    const campos = r.error.issues.map((i) => ({
      campo: i.path.join("."),
      mensaje: i.message,
    }));
    return { ok: false, respuesta: c.json({ error: "validacion", campos }, 400) };
  }
  return { ok: true, datos: r.data };
}
