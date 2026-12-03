import { marked } from "marked";
import { useMemo } from "react";
import { Pantalla } from "../../components/Pantalla";
// Una sola fuente: el aviso vive en docs/ y la web muestra la parte para usuarias.
import avisoMd from "../../../../../docs/aviso-de-privacidad.md?raw";
import "./Legal.css";

/** Quita el encabezado de trabajo y las notas para el desarrollo del documento. */
export function parteParaUsuarias(md: string): string {
  const inicio = md.indexOf("## 1.");
  const fin = md.indexOf("## Notas para el desarrollo");
  const cuerpo = md.slice(inicio === -1 ? 0 : inicio, fin === -1 ? undefined : fin);
  return cuerpo.replace(/\n---\s*$/, "").trim();
}

export function AvisoPrivacidad() {
  // Contenido propio del repo (no lo escribe ninguna usuaria), por eso se puede insertar como HTML.
  const html = useMemo(() => marked.parse(parteParaUsuarias(avisoMd), { async: false }), []);
  return (
    <Pantalla titulo="Aviso de privacidad" volver="/">
      <p className="aviso-medico">
        Versión borrador: los datos entre [corchetes] se completan antes del lanzamiento público.
      </p>
      <article className="legal" dangerouslySetInnerHTML={{ __html: html }} />
    </Pantalla>
  );
}
