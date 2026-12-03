import { useState } from "react";
import { MensajeError } from "../../components/Pantalla";
import { api } from "../../lib/api";

const ANIMOS = [
  { valor: 1, texto: "Agotada/o" },
  { valor: 2, texto: "Cansada/o" },
  { valor: 3, texto: "Normal" },
  { valor: 4, texto: "Bien" },
  { valor: 5, texto: "Con energía" },
];

/** Check-in en 10 segundos: horas de sueño y ánimo del 1 al 5. */
export function Checkin({ alGuardar }: { alGuardar: () => Promise<void> | void }) {
  const [horas, setHoras] = useState(7);
  const [animo, setAnimo] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function guardar() {
    if (animo === null) return setError("Elige cómo te sientes.");
    setEnviando(true);
    try {
      await api.post("/checkins", { horasSueno: horas, animo });
      await alGuardar();
    } catch {
      setError("No pudimos guardar tu check-in. Intenta de nuevo.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className="tarjeta checkin" aria-labelledby="titulo-checkin">
      <h3 id="titulo-checkin">¿Cómo llegas hoy?</h3>
      <div className="campo">
        <label htmlFor="horas">
          Horas que dormiste: <strong>{horas}</strong>
        </label>
        <input
          id="horas"
          type="range"
          min={0}
          max={12}
          step={0.5}
          value={horas}
          onChange={(e) => setHoras(Number(e.target.value))}
        />
      </div>
      <fieldset className="campo">
        <legend>¿Cómo te sientes?</legend>
        <div className="opciones opciones--animo">
          {ANIMOS.map((a) => (
            <label key={a.valor} className="opcion">
              <input
                type="radio"
                name="animo"
                checked={animo === a.valor}
                onChange={() => setAnimo(a.valor)}
              />
              <span>{a.texto}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <MensajeError>{error}</MensajeError>
      <button className="boton boton--progreso boton--bloque" onClick={guardar} disabled={enviando}>
        {enviando ? "Guardando…" : "Listo"}
      </button>
    </section>
  );
}
