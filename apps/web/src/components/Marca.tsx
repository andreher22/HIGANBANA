import "./Marca.css";

type Props = { tamano?: "chica" | "grande"; conLirio?: boolean };

/** Logo de Itzel: el lirio (Lycoris radiata) y el nombre en Cascadia Code. */
export function Marca({ tamano = "chica", conLirio = true }: Props) {
  return (
    <span className={`marca marca--${tamano}`}>
      {conLirio && <img src="/lirio.png" alt="" className="marca__lirio" />}
      <span className="marca__nombre">Higanbana</span>
    </span>
  );
}
