import { MarcoApp } from "../../components/MarcoApp";
import { Cargando, MensajeError } from "../../components/Pantalla";
import { AvisoGym, useHoy } from "./Hoy";
import { Semana } from "./Semana";

export function PaginaSemana() {
  const { datos, error } = useHoy();
  return (
    <MarcoApp titulo="Tu semana">
      <h2>Tu semana</h2>
      <AvisoGym />
      <MensajeError>{error}</MensajeError>
      {datos ? <Semana plan={datos.plan} hoy={datos.dia} /> : !error && <Cargando />}
      <p className="texto-tenue">
        Las fichas están en borrador mientras se validan. Cada ejercicio indica su fuente.
      </p>
    </MarcoApp>
  );
}
