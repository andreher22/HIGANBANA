import type { EjercicioPlan } from "@higanbana/shared";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { MarcoApp } from "../../components/MarcoApp";
import { Cargando, MensajeError } from "../../components/Pantalla";
import { api } from "../../lib/api";
import { ejercicio } from "../../lib/catalogo";
import { cuantosPendientes, enviarPendientes, guardarSeries, type Pendiente } from "../../lib/pendientes";
import { Ficha } from "./Ficha";
import { useHoy } from "./Hoy";

const DIFICULTADES: { valor: Pendiente["dificultad"]; texto: string }[] = [
  { valor: "facil", texto: "Fácil" },
  { valor: "bien", texto: "Bien" },
  { valor: "dificil", texto: "Difícil" },
  { valor: "no_pude_mas", texto: "No pude más" },
];

const DESCANSO_SEG = 60;

type Registro = { id: number; bloquesHechos: string[]; terminada: boolean };

export function Sesion() {
  const { datos, error } = useHoy();
  const [parametros] = useSearchParams();
  // ?dia=N: adelantar la sesión de otro día de esta semana (sin ajuste del check-in de hoy).
  const diaPedido = Number(parametros.get("dia")) || null;
  const dia = diaPedido ?? datos?.dia ?? null;
  const sesionDelDia =
    datos && dia
      ? dia === datos.dia
        ? datos.sesion
        : (datos.plan.sesiones.find((s) => s.dia === dia) ?? null)
      : null;
  const [registro, setRegistro] = useState<Registro | null>(null);
  const [errorSesion, setErrorSesion] = useState("");

  // Empieza (o retoma) la sesión de hoy en la API.
  useEffect(() => {
    if (!sesionDelDia || !dia) return;
    api
      .post<Registro>("/sesiones", { dia })
      .then(setRegistro)
      .catch(() => setErrorSesion("No pudimos empezar la sesión. Revisa tu conexión."));
    void enviarPendientes();
  }, [sesionDelDia, dia]);

  if (error || errorSesion) {
    return (
      <MarcoApp titulo="Sesión">
        <MensajeError>{error || errorSesion}</MensajeError>
        <Link to="/app" className="boton boton--secundario">
          Volver a Hoy
        </Link>
      </MarcoApp>
    );
  }
  if (!datos || (sesionDelDia && !registro)) {
    return (
      <MarcoApp titulo="Sesión">
        <Cargando />
      </MarcoApp>
    );
  }
  if (!sesionDelDia || !registro) {
    return (
      <MarcoApp titulo="Sesión">
        <p>Hoy no hay sesión: toca descanso.</p>
        <Link to="/app" className="boton boton--secundario">
          Volver a Hoy
        </Link>
      </MarcoApp>
    );
  }
  return <Entrenar ejercicios={sesionDelDia.ejercicios} registro={registro} alCambiar={setRegistro} />;
}

function Entrenar({
  ejercicios,
  registro,
  alCambiar,
}: {
  ejercicios: EjercicioPlan[];
  registro: Registro;
  alCambiar: (r: Registro) => void;
}) {
  const ordenados = useMemo(
    () => [...ejercicios].sort((a, b) => a.bloque.localeCompare(b.bloque)),
    [ejercicios],
  );
  const claveHechos = `higanbana:hechos:${registro.id}`;
  const [hechos, setHechos] = useState<number[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(claveHechos) ?? "[]") as number[];
    } catch {
      return [];
    }
  });
  const primeroPendiente = ordenados.findIndex((x) => !hechos.includes(x.ejercicioId));
  const [indice, setIndice] = useState(primeroPendiente === -1 ? 0 : primeroPendiente);
  const [aviso, setAviso] = useState("");
  const terminoTodo = hechos.length >= ordenados.length;
  const actual = ordenados[indice];

  async function marcarBloques(nuevosHechos: number[], terminada: boolean) {
    const bloques = (["A", "B", "C", "D"] as const).filter((b) => {
      const del = ordenados.filter((x) => x.bloque === b);
      return del.length > 0 && del.every((x) => nuevosHechos.includes(x.ejercicioId));
    });
    if (
      bloques.join() === [...registro.bloquesHechos].sort().join() &&
      terminada === registro.terminada
    ) {
      return;
    }
    try {
      alCambiar(await api.patch<Registro>(`/sesiones/${registro.id}`, { bloquesHechos: bloques, terminada }));
    } catch {
      setAviso("Guardamos tu avance en este teléfono; se sincroniza cuando vuelva la conexión.");
    }
  }

  async function alTerminarEjercicio(p: Omit<Pendiente, "sesionId">) {
    const ok = await guardarSeries({ ...p, sesionId: registro.id });
    setAviso(
      ok
        ? ""
        : `Sin conexión: ${cuantosPendientes()} ejercicio(s) se guardarán cuando vuelva la señal.`,
    );
    await avanzar(p.ejercicioId);
  }

  // D5: saltar por dolor cuenta como hecho para el bloque (no se castiga cuidarse).
  async function alSaltarPorDolor(ejercicioId: number) {
    await avanzar(ejercicioId);
  }

  async function avanzar(ejercicioId: number) {
    const nuevos = [...new Set([...hechos, ejercicioId])];
    setHechos(nuevos);
    localStorage.setItem(claveHechos, JSON.stringify(nuevos));
    const todos = nuevos.length >= ordenados.length;
    await marcarBloques(nuevos, todos);
    const siguiente = ordenados.findIndex((x) => !nuevos.includes(x.ejercicioId));
    if (siguiente !== -1) setIndice(siguiente);
  }

  const hechoA = registro.bloquesHechos.includes("A");

  if (terminoTodo || registro.terminada) {
    return (
      <MarcoApp titulo="Sesión terminada">
        <div className="tarjeta sesion__fin">
          <img src="/lirio.png" alt="" width={160} />
          <h2>¡Sesión completa!</h2>
          <p>Cada sesión cuenta. Tu progreso ya quedó guardado.</p>
          <MensajeError>{aviso}</MensajeError>
          <Link to="/app/progreso" className="boton boton--progreso">
            Ver mi progreso
          </Link>
          <Link to="/app" className="boton boton--secundario">
            Volver a Hoy
          </Link>
        </div>
      </MarcoApp>
    );
  }

  return (
    <MarcoApp titulo="Sesión">
      <div className="sesion__progreso" aria-label={`Ejercicio ${indice + 1} de ${ordenados.length}`}>
        {ordenados.map((x, i) => (
          <button
            key={x.ejercicioId}
            className="sesion__punto"
            data-bloque={x.bloque}
            data-hecho={hechos.includes(x.ejercicioId)}
            data-actual={i === indice}
            onClick={() => setIndice(i)}
            aria-label={`${ejercicio(x.ejercicioId)?.nombre} (bloque ${x.bloque})`}
          />
        ))}
      </div>
      {hechoA && (
        <p className="aviso-ajuste" role="status">
          ¡Bloque A hecho! Con el A ya cuenta el día. Puedes seguir o terminar aquí.
        </p>
      )}
      <MensajeError>{aviso}</MensajeError>
      {actual && (
        <TarjetaEjercicio
          key={actual.ejercicioId}
          x={actual}
          sesionId={registro.id}
          alTerminar={alTerminarEjercicio}
          alSaltar={alSaltarPorDolor}
        />
      )}
      {hechoA && (
        <button className="boton boton--secundario" onClick={() => void marcarBloques(hechos, true)}>
          Terminar la sesión aquí
        </button>
      )}
    </MarcoApp>
  );
}

function TarjetaEjercicio({
  x,
  sesionId,
  alTerminar,
  alSaltar,
}: {
  x: EjercicioPlan;
  sesionId: number;
  alTerminar: (p: Omit<Pendiente, "sesionId">) => Promise<void>;
  alSaltar: (ejercicioId: number) => Promise<void>;
}) {
  const e = ejercicio(x.ejercicioId);
  const [reps, setReps] = useState<number[]>(() => Array.from({ length: x.series }, () => x.repsMax));
  const [dificultad, setDificultad] = useState<Pendiente["dificultad"] | null>(null);
  const [verFicha, setVerFicha] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [dolor, setDolor] = useState<"pregunta" | "version_facil" | null>(null);
  const unidad = x.unidad === "segundos" ? "segundos" : "repeticiones";

  async function reportarDolor(accion: "version_facil" | "saltar") {
    // Se intenta registrar; si falla la red, no bloquea a la usuaria.
    await api.post(`/sesiones/${sesionId}/dolor`, { ejercicioId: x.ejercicioId, accion }).catch(() => {});
    if (accion === "saltar") await alSaltar(x.ejercicioId);
    else setDolor("version_facil");
  }

  if (!e) return null;

  async function guardar() {
    if (!dificultad) return setError("Dinos qué tan difícil fue.");
    setGuardando(true);
    await alTerminar({
      ejercicioId: x.ejercicioId,
      dificultad,
      series: reps.map((r, i) => ({ numero: i + 1, reps: r })),
    });
    setGuardando(false);
  }

  return (
    <article className="tarjeta sesion__ejercicio">
      <header className="semana__encabezado">
        <span className={`bloque bloque--${x.bloque}`}>{x.bloque}</span>
        <h2 style={{ margin: 0 }}>{e.nombre}</h2>
      </header>
      <p className="sesion__dosis">
        {x.series} series de {x.repsMin === x.repsMax ? x.repsMin : `${x.repsMin} a ${x.repsMax}`}{" "}
        {unidad}
        {x.porLado ? " por lado" : ""} · termina con {x.rir} en reserva
      </p>

      <button className="boton boton--secundario" onClick={() => setVerFicha((v) => !v)} aria-expanded={verFicha}>
        {verFicha ? "Ocultar cómo se hace" : "Ver cómo se hace"}
      </button>
      {verFicha && <Ficha e={e} />}

      {dolor === null && (
        <button className="boton boton--secundario sesion__dolor" onClick={() => setDolor("pregunta")}>
          Me duele
        </button>
      )}
      {dolor === "pregunta" && (
        <div className="perfil__confirmar" role="alertdialog" aria-labelledby={`dolor-${x.ejercicioId}`}>
          <p id={`dolor-${x.ejercicioId}`}>
            <strong>Para este ejercicio.</strong> Las agujetas son normales; el dolor punzante o en
            una articulación no. Si el dolor es fuerte o no se va, consulta a un profesional de la
            salud.
          </p>
          <div className="acciones">
            {e.ficha.masFacil && (
              <button className="boton boton--progreso" onClick={() => void reportarDolor("version_facil")}>
                Probar la versión más fácil
              </button>
            )}
            <button className="boton" onClick={() => void reportarDolor("saltar")}>
              Saltar este ejercicio
            </button>
            <button className="boton boton--secundario" onClick={() => setDolor(null)}>
              Fue una falsa alarma
            </button>
          </div>
        </div>
      )}
      {dolor === "version_facil" && (
        <p className="aviso-ajuste" role="status">
          Versión más fácil: <strong>{e.ficha.masFacil}</strong>. Si vuelve a doler, salta el
          ejercicio. No te lo propondremos en las próximas 2 semanas.
        </p>
      )}

      <fieldset className="campo">
        <legend>¿Cuántas {unidad} hiciste?</legend>
        <div className="sesion__series">
          {reps.map((r, i) => (
            <label key={i} className="campo">
              <span className="campo__ayuda">Serie {i + 1}</span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={100}
                value={r}
                onChange={(ev) => {
                  const n = Math.max(0, Math.min(100, Number(ev.target.value) || 0));
                  setReps((lista) => lista.map((v, j) => (j === i ? n : v)));
                }}
              />
            </label>
          ))}
        </div>
      </fieldset>

      <Descanso />

      <fieldset className="campo">
        <legend>¿Qué tan difícil fue?</legend>
        <div className="opciones">
          {DIFICULTADES.map((d) => (
            <label key={d.valor} className="opcion">
              <input
                type="radio"
                name={`dificultad-${x.ejercicioId}`}
                checked={dificultad === d.valor}
                onChange={() => setDificultad(d.valor)}
              />
              <span>{d.texto}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <MensajeError>{error}</MensajeError>
      <button className="boton boton--bloque" onClick={guardar} disabled={guardando}>
        {guardando ? "Guardando…" : "Listo, siguiente"}
      </button>
    </article>
  );
}

/** Temporizador de descanso entre series. */
function Descanso() {
  const [restante, setRestante] = useState(0);
  const intervalo = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearInterval(intervalo.current), []);

  function empezar() {
    window.clearInterval(intervalo.current);
    setRestante(DESCANSO_SEG);
    intervalo.current = window.setInterval(() => {
      setRestante((s) => {
        if (s <= 1) {
          window.clearInterval(intervalo.current);
          navigator.vibrate?.(200);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
  }

  return (
    <div className="sesion__descanso">
      {restante > 0 ? (
        <p role="timer" aria-live="polite">
          Descansa: <strong>{restante} s</strong>
        </p>
      ) : (
        <button className="boton boton--progreso" onClick={empezar}>
          Descanso de {DESCANSO_SEG} s
        </button>
      )}
    </div>
  );
}
