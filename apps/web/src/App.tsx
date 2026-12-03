import { Navigate, Route, Routes } from "react-router";
import { Cargando, MensajeError, Pantalla } from "./components/Pantalla";
import { Entrar, RevisaTuCorreo } from "./features/auth/Entrar";
import { Registro } from "./features/auth/Registro";
import { Inicio } from "./features/inicio/Inicio";
import { AvisoPrivacidad } from "./features/legal/AvisoPrivacidad";
import { Terminos } from "./features/legal/Terminos";
import { Consentimiento, SinConsentimientoSalud } from "./features/onboarding/Consentimiento";
import { Cuestionario } from "./features/onboarding/Cuestionario";
import { MensajeSeguridad } from "./features/onboarding/ResultadoSeguridad";
import { Perfil } from "./features/perfil/Perfil";
import { Progreso } from "./features/progreso/Progreso";
import { Hoy } from "./features/rutinas/Hoy";
import { PaginaSemana } from "./features/rutinas/PaginaSemana";
import { Sesion } from "./features/rutinas/Sesion";
import { useSesion } from "./lib/sesion";

export function App() {
  return (
    <Routes>
      <Route path="/" element={<Inicio />} />
      <Route path="/registro" element={<Registro />} />
      <Route path="/entrar" element={<Entrar />} />
      <Route path="/revisa-tu-correo" element={<RevisaTuCorreo />} />
      <Route path="/aviso-de-privacidad" element={<AvisoPrivacidad />} />
      <Route path="/terminos" element={<Terminos />} />
      <Route path="/solo-mayores" element={<MensajeSeguridad resultado={{ tipo: "bloqueado", motivo: "menor_de_edad" }} />} />
      <Route path="/app/*" element={<ZonaPrivada />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

/**
 * Decide qué ve la usuaria según lo que le falta:
 * sesión → aviso → consentimiento de salud → cuestionario → filtro de seguridad → app.
 */
function ZonaPrivada() {
  const { cargando, sesion, yo, errorYo, recargarYo } = useSesion();

  if (cargando) return <Cargando />;
  if (!sesion) return <Navigate to="/entrar" replace />;
  if (errorYo) {
    return (
      <Pantalla titulo="Sin conexión">
        <MensajeError>{errorYo}</MensajeError>
        <button className="boton" onClick={() => void recargarYo()}>
          Reintentar
        </button>
      </Pantalla>
    );
  }
  if (!yo) return <Cargando />;
  if (!yo.consentimientos.avisoPrivacidad) return <Consentimiento />;
  if (!yo.consentimientos.datosSalud) return <SinConsentimientoSalud />;
  if (!yo.cuestionarioCompleto) return <Cuestionario />;
  if (yo.seguridad && !["ok", "limitar_intensidad"].includes(yo.seguridad.tipo)) {
    return <MensajeSeguridad resultado={yo.seguridad} />;
  }
  return <AppPrincipal />;
}

function AppPrincipal() {
  return (
    <Routes>
      <Route index element={<Hoy />} />
      <Route path="sesion" element={<Sesion />} />
      <Route path="semana" element={<PaginaSemana />} />
      <Route path="progreso" element={<Progreso />} />
      <Route path="perfil" element={<Perfil />} />
      <Route path="*" element={<Navigate to="/app" replace />} />
    </Routes>
  );
}
