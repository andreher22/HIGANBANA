import {
  CuestionarioSchema,
  type CuestionarioEntrada,
  type EquipoCasa,
  type Lugar,
  type ZonaDolor,
} from "@higanbana/shared";
import { useState, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { MensajeError, Pantalla } from "../../components/Pantalla";
import { api, ErrorApi } from "../../lib/api";
import { useSesion } from "../../lib/sesion";
import type { Yo } from "../../lib/tipos";

type SiNo = boolean | null;

// Textos de la parte 1 del cuestionario (estudio, sección 7).
const PREGUNTAS_SEGURIDAD = [
  {
    clave: "condicionCardiometabolica",
    texto:
      "¿Un médico te ha dicho que tienes alguna condición del corazón, presión alta, diabetes o enfermedad renal?",
  },
  {
    clave: "sintomasConEsfuerzo",
    texto: "¿Sientes dolor en el pecho, mareo, falta de aire inusual o desmayos al hacer esfuerzo?",
  },
  { clave: "embarazoOPosparto", texto: "¿Estás embarazada o tuviste un parto en los últimos 6 meses?" },
  { clave: "lesionReciente", texto: "¿Tienes una lesión reciente que te limite?" },
  { clave: "cirugiaUltimoAnio", texto: "¿Tuviste una cirugía en el último año?" },
] as const;

type ClaveSeguridad = (typeof PREGUNTAS_SEGURIDAD)[number]["clave"];

const OBJETIVOS = [
  { valor: "empezar", texto: "Empezar a moverme" },
  { valor: "fuerza", texto: "Ganar fuerza" },
  { valor: "resistencia", texto: "Tener más resistencia" },
  { valor: "bienestar", texto: "Sentirme bien" },
] as const;

const NIVELES = [
  { valor: 1, texto: "Nunca he entrenado o lo dejé hace más de 3 meses" },
  { valor: 2, texto: "Entreno a veces" },
  { valor: 3, texto: "Entreno seguido desde hace meses" },
] as const;

// Escalera de saltos (estudio, sección 6).
const ETAPAS_SALTOS = [
  { valor: 0, texto: "Sin saltos", ayuda: "Primeras semanas, o si te duele la rodilla o el tobillo" },
  { valor: 1, texto: "Saltos suaves", ayuda: "Sin dolor y con buena técnica de sentadilla" },
  { valor: 2, texto: "Saltos moderados", ayuda: "Después de 3 o 4 semanas sin molestias" },
  { valor: 3, texto: "Saltos intensos", ayuda: "Ya entrenas con saltos seguido" },
] as const;

export const EQUIPO: { valor: EquipoCasa; texto: string }[] = [
  { valor: "tapete", texto: "Tapete" },
  { valor: "silla", texto: "Silla firme" },
  { valor: "escalon", texto: "Escalón o cajón firme" },
  { valor: "banda", texto: "Banda elástica" },
  { valor: "mancuernas", texto: "Mancuernas" },
  { valor: "cuerda", texto: "Cuerda para saltar" },
];

// Estudio, sección 6: zonas por las que pregunta la app.
export const ZONAS: { valor: ZonaDolor; texto: string }[] = [
  { valor: "rodilla", texto: "Rodilla" },
  { valor: "espalda_baja", texto: "Espalda baja" },
  { valor: "hombro", texto: "Hombro" },
  { valor: "muneca", texto: "Muñeca" },
  { valor: "tobillo", texto: "Tobillo" },
];

export const LUGARES: { valor: Lugar; texto: string }[] = [
  { valor: "casa", texto: "En casa" },
  { valor: "gym", texto: "En el gym" },
  { valor: "ambos", texto: "En los dos" },
];

const TOTAL_PASOS = 4;

type Props = {
  /** Si viene, el cuestionario se abre con estos datos (para cambiar respuestas). */
  inicial?: Yo | null;
  /** Para volver sin guardar cuando se están cambiando respuestas. */
  alCancelar?: () => void;
};

export function Cuestionario({ inicial, alCancelar }: Props = {}) {
  const navegar = useNavigate();
  const { recargarYo } = useSesion();
  const [paso, setPaso] = useState(1);
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  const p = inicial?.preferencias;
  const [nombre, setNombre] = useState(inicial?.perfil?.nombre ?? "");
  const [fechaNacimiento, setFechaNacimiento] = useState(inicial?.perfil?.fechaNacimiento ?? "");
  const [sexo, setSexo] = useState<"mujer" | "hombre" | "prefiero_no_decir" | "">(
    (inicial?.perfil?.sexo as "mujer" | "hombre" | "prefiero_no_decir" | null) ?? "",
  );
  const [seguridad, setSeguridad] = useState<Record<ClaveSeguridad, SiNo>>({
    condicionCardiometabolica: null,
    sintomasConEsfuerzo: null,
    embarazoOPosparto: null,
    lesionReciente: null,
    cirugiaUltimoAnio: null,
  });
  const [zonasDolor, setZonasDolor] = useState<ZonaDolor[]>((inicial?.zonasDolor ?? []) as ZonaDolor[]);
  const [lugar, setLugar] = useState<Lugar>((inicial?.perfil?.lugar as Lugar | undefined) ?? "casa");
  const [objetivo, setObjetivo] = useState<(typeof OBJETIVOS)[number]["valor"] | "">(
    (p?.objetivo as (typeof OBJETIVOS)[number]["valor"] | undefined) ?? "",
  );
  const [dias, setDias] = useState(p?.diasPorSemana ?? 3);
  const [minutos, setMinutos] = useState<15 | 30 | 45>(p?.minutos ?? 30);
  const [equipo, setEquipo] = useState<EquipoCasa[]>(p?.equipo ?? ["tapete"]);
  const [nivel, setNivel] = useState<number | null>(p?.nivel ?? null);
  const [etapaSaltos, setEtapaSaltos] = useState(p?.etapaSaltos ?? 0);
  const [respira, setRespira] = useState(p?.respira ?? false);

  function validarPaso(): string {
    if (paso === 1) {
      if (!nombre.trim()) return "Escribe tu nombre.";
      if (!fechaNacimiento) return "Escribe tu fecha de nacimiento.";
    }
    if (paso === 2 && Object.values(seguridad).some((v) => v === null))
      return "Contesta las 5 preguntas.";
    if (paso === 3 && !objetivo) return "Elige tu objetivo.";
    if (paso === 4 && nivel === null) return "Elige tu nivel.";
    return "";
  }

  function siguiente() {
    const e = validarPaso();
    setError(e);
    if (!e) setPaso((p) => p + 1);
  }

  async function enviar() {
    const e = validarPaso();
    if (e) return setError(e);
    const datos: CuestionarioEntrada = {
      tu: { nombre: nombre.trim(), fechaNacimiento, ...(sexo ? { sexo } : {}) },
      seguridad: { ...(seguridad as Record<ClaveSeguridad, boolean>), zonasDolor },
      semana: { objetivo: objetivo || "empezar", lugar, diasPorSemana: dias, minutos, equipo },
      partida: { nivel: nivel ?? 1, etapaSaltos, respira },
    };
    const r = CuestionarioSchema.safeParse(datos);
    if (!r.success) return setError(r.error.issues[0]?.message ?? "Revisa tus respuestas.");
    setEnviando(true);
    try {
      await api.post("/cuestionario", r.data);
      await recargarYo();
      alCancelar?.();
      navegar("/app");
    } catch (err) {
      if (err instanceof ErrorApi && err.codigo === "menor_de_edad") {
        navegar("/solo-mayores");
      } else if (err instanceof ErrorApi && err.codigo === "sin_consentimiento_salud") {
        await recargarYo();
        navegar("/app");
      } else {
        setError("No pudimos guardar tus respuestas. Intenta de nuevo.");
      }
    } finally {
      setEnviando(false);
    }
  }

  const titulos = ["Tú", "Tu seguridad", "Tu semana", "Tu punto de partida"];

  return (
    <Pantalla titulo={titulos[paso - 1] ?? ""}>
      <div className="pasos" aria-label={`Paso ${paso} de ${TOTAL_PASOS}`}>
        {Array.from({ length: TOTAL_PASOS }, (_, i) => (
          <span key={i} data-activo={i < paso} />
        ))}
      </div>

      <div className="formulario">
        {paso === 1 && (
          <>
            <div className="campo">
              <label htmlFor="nombre">¿Cómo te llamas?</label>
              <input
                id="nombre"
                type="text"
                autoComplete="given-name"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
              />
            </div>
            <div className="campo">
              <label htmlFor="nacimiento">Fecha de nacimiento</label>
              <input
                id="nacimiento"
                type="date"
                value={fechaNacimiento}
                max={new Date().toISOString().slice(0, 10)}
                onChange={(e) => setFechaNacimiento(e.target.value)}
              />
              <span className="campo__ayuda">Solo para confirmar que tienes 18 años o más.</span>
            </div>
            <Opciones
              titulo="Sexo (opcional)"
              nombre="sexo"
              valor={sexo}
              onCambio={(v) => setSexo(v as typeof sexo)}
              opciones={[
                { valor: "mujer", texto: "Mujer" },
                { valor: "hombre", texto: "Hombre" },
                { valor: "prefiero_no_decir", texto: "Prefiero no decir" },
              ]}
            />
          </>
        )}

        {paso === 2 && (
          <>
            <p className="aviso-medico">
              Higanbana no es consejo médico. Estas preguntas sirven para saber si conviene que
              consultes a un profesional de la salud antes de empezar.
            </p>
            {PREGUNTAS_SEGURIDAD.map((p) => (
              <fieldset key={p.clave} className="pregunta-si-no">
                <legend>{p.texto}</legend>
                <div className="opciones">
                  {[
                    { v: true, t: "Sí" },
                    { v: false, t: "No" },
                  ].map((o) => (
                    <label key={o.t} className="opcion">
                      <input
                        type="radio"
                        name={p.clave}
                        checked={seguridad[p.clave] === o.v}
                        onChange={() => setSeguridad((s) => ({ ...s, [p.clave]: o.v }))}
                      />
                      <span>{o.t}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
            <fieldset className="campo">
              <legend>¿Te duele ahora alguna de estas zonas?</legend>
              <span className="campo__ayuda">
                Marca solo si hay dolor actual. Quitamos o cambiamos los ejercicios que la cargan.
                Si no te duele nada, déjalas sin marcar.
              </span>
              <Casillas opciones={ZONAS} valores={zonasDolor} alCambiar={setZonasDolor} />
            </fieldset>
          </>
        )}

        {paso === 3 && (
          <>
            <Opciones
              titulo="¿Qué quieres lograr?"
              nombre="objetivo"
              valor={objetivo}
              onCambio={(v) => setObjetivo(v as typeof objetivo)}
              opciones={[...OBJETIVOS]}
            />
            <Opciones
              titulo="¿Dónde entrenas?"
              nombre="lugar"
              valor={lugar}
              onCambio={(v) => setLugar(v as Lugar)}
              opciones={LUGARES}
            />
            {lugar !== "casa" && (
              <p className="aviso-ajuste" role="status">
                Las rutinas de gym llegan pronto. Mientras, te armamos tu semana para hacerla en
                casa; ya guardamos que también quieres gym.
              </p>
            )}
            <Opciones
              titulo="¿Cuántos días a la semana?"
              nombre="dias"
              valor={String(dias)}
              onCambio={(v) => setDias(Number(v))}
              opciones={[2, 3, 4, 5].map((d) => ({ valor: String(d), texto: `${d} días` }))}
            />
            <Opciones
              titulo="¿Cuántos minutos por sesión?"
              nombre="minutos"
              valor={String(minutos)}
              onCambio={(v) => setMinutos(Number(v) as 15 | 30 | 45)}
              opciones={[15, 30, 45].map((m) => ({ valor: String(m), texto: `${m} min` }))}
              ayuda="Con 15 minutos haces el bloque A, y ese día ya cuenta."
            />
            <fieldset className="campo">
              <legend>¿Qué tienes en casa?</legend>
              <span className="campo__ayuda">Además del piso y una pared. Marca lo que tengas.</span>
              <Casillas opciones={EQUIPO} valores={equipo} alCambiar={setEquipo} />
            </fieldset>
          </>
        )}

        {paso === 4 && (
          <>
            <Opciones
              titulo="¿Cómo describes tu experiencia?"
              nombre="nivel"
              valor={nivel === null ? "" : String(nivel)}
              onCambio={(v) => setNivel(Number(v))}
              opciones={NIVELES.map((n) => ({ valor: String(n.valor), texto: n.texto }))}
              columna
            />
            <Opciones
              titulo="Saltos"
              nombre="saltos"
              valor={String(etapaSaltos)}
              onCambio={(v) => setEtapaSaltos(Number(v))}
              opciones={ETAPAS_SALTOS.map((e) => ({
                valor: String(e.valor),
                texto: (
                  <>
                    <strong>{e.texto}</strong>
                    <small className="texto-tenue">{e.ayuda}</small>
                  </>
                ),
              }))}
              columna
            />
            <div className="tarjeta">
              <label className="casilla">
                <input type="checkbox" checked={respira} onChange={(e) => setRespira(e.target.checked)} />
                <span>
                  <strong>Quiero el módulo Respira</strong> (opcional): ejercicios de respiración y
                  postura.
                </span>
              </label>
              <p className="campo__ayuda">
                No es un tratamiento ni reduce cintura. No se ofrece en embarazo ni con presión alta.
                Las fichas de Respira están en preparación: aparecerán en tu semana cuando estén
                listas.
              </p>
            </div>
          </>
        )}

        <MensajeError>{error}</MensajeError>

        <div className="acciones">
          {paso === 1 && alCancelar && (
            <button type="button" className="boton boton--secundario" onClick={alCancelar}>
              Cancelar
            </button>
          )}
          {paso > 1 && (
            <button
              type="button"
              className="boton boton--secundario"
              onClick={() => {
                setError("");
                setPaso((p) => p - 1);
              }}
            >
              Atrás
            </button>
          )}
          {paso < TOTAL_PASOS ? (
            <button type="button" className="boton" onClick={siguiente}>
              Siguiente
            </button>
          ) : (
            <button type="button" className="boton" onClick={enviar} disabled={enviando}>
              {enviando ? "Guardando…" : "Terminar"}
            </button>
          )}
        </div>
      </div>
    </Pantalla>
  );
}

type PropsOpciones = {
  titulo: string;
  nombre: string;
  valor: string;
  onCambio: (v: string) => void;
  opciones: { valor: string; texto: ReactNode }[];
  ayuda?: string;
  columna?: boolean;
};

function Opciones({ titulo, nombre, valor, onCambio, opciones, ayuda, columna }: PropsOpciones) {
  return (
    <fieldset className="campo">
      <legend>{titulo}</legend>
      {ayuda && <span className="campo__ayuda">{ayuda}</span>}
      <div className="opciones" style={columna ? { gridTemplateColumns: "1fr" } : undefined}>
        {opciones.map((o) => (
          <label key={o.valor} className="opcion">
            <input
              type="radio"
              name={nombre}
              checked={valor === o.valor}
              onChange={() => onCambio(o.valor)}
            />
            <span style={{ display: "grid", gap: "0.125rem" }}>{o.texto}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Grupo de casillas (varias opciones a la vez). */
export function Casillas<T extends string>({
  opciones,
  valores,
  alCambiar,
  deshabilitado,
}: {
  opciones: { valor: T; texto: string }[];
  valores: T[];
  alCambiar: (v: T[]) => void;
  deshabilitado?: boolean;
}) {
  return (
    <div className="opciones">
      {opciones.map((o) => (
        <label key={o.valor} className="opcion">
          <input
            type="checkbox"
            checked={valores.includes(o.valor)}
            disabled={deshabilitado}
            onChange={(ev) =>
              alCambiar(ev.target.checked ? [...valores, o.valor] : valores.filter((x) => x !== o.valor))
            }
          />
          <span>{o.texto}</span>
        </label>
      ))}
    </div>
  );
}
