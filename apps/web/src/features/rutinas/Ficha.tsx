import type { Ejercicio } from "@higanbana/shared";

/** La ficha de un ejercicio, en palabras sencillas (docs/fichas). */
export function Ficha({ e }: { e: Ejercicio }) {
  const f = e.ficha;
  return (
    <div className="ficha">
      {e.estado === "borrador" && (
        <p className="etiqueta etiqueta--borrador" title="Contenido por validar">
          Borrador · por validar
        </p>
      )}
      <section>
        <h4>Posición</h4>
        <p>{f.posicion}</p>
      </section>
      <section>
        <h4>Movimiento</h4>
        <ol>
          {f.pasos.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ol>
      </section>
      {f.pistas && (
        <section>
          <h4>Pistas</h4>
          <p>{f.pistas}</p>
        </section>
      )}
      {f.dondeSentirlo && (
        <section>
          <h4>Dónde sentirlo</h4>
          <p>{f.dondeSentirlo}</p>
        </section>
      )}
      {f.errores.length > 0 && (
        <section>
          <h4>Errores comunes</h4>
          <ul>
            {f.errores.map((x) => (
              <li key={x.error}>
                <strong>{x.error}</strong>
                {x.correccion && <> → {x.correccion}</>}
              </li>
            ))}
          </ul>
        </section>
      )}
      <section>
        <h4>Ritmo</h4>
        <p>{f.ritmo}</p>
      </section>
      {(f.masFacil || f.masDificil) && (
        <section className="ficha__variantes">
          {f.masFacil && (
            <p>
              <strong>Más fácil:</strong> {f.masFacil}
            </p>
          )}
          {f.masDificil && (
            <p>
              <strong>Más difícil:</strong> {f.masDificil}
            </p>
          )}
        </section>
      )}
      <p className="aviso-medico">
        <strong>Señal para parar:</strong> dolor punzante o dolor en una articulación. Las agujetas
        son normales; el dolor punzante no.
      </p>
      <p className="texto-tenue ficha__fuente">Fuente: {e.fuente}</p>
    </div>
  );
}
