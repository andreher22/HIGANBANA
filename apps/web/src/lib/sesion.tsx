import type { Session } from "@supabase/supabase-js";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api } from "./api";
import { supabase } from "./supabase";
import type { Yo } from "./tipos";

type EstadoSesion = {
  cargando: boolean;
  sesion: Session | null;
  yo: Yo | null;
  errorYo: string | null;
  recargarYo: () => Promise<void>;
  salir: () => Promise<void>;
};

const Contexto = createContext<EstadoSesion | null>(null);

export function ProveedorSesion({ children }: { children: ReactNode }) {
  const [sesion, setSesion] = useState<Session | null>(null);
  const [yo, setYo] = useState<Yo | null>(null);
  const [errorYo, setErrorYo] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);

  const recargarYo = useCallback(async () => {
    try {
      setYo(await api.get<Yo>("/yo"));
      setErrorYo(null);
    } catch {
      setErrorYo("No pudimos conectar con el servidor. Intenta de nuevo.");
    }
  }, []);

  useEffect(() => {
    let activo = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!activo) return;
      setSesion(data.session);
      if (data.session) await recargarYo();
      setCargando(false);
    });
    const { data } = supabase.auth.onAuthStateChange((evento, nueva) => {
      setSesion(nueva);
      if (evento === "SIGNED_OUT") setYo(null);
      if (evento === "SIGNED_IN") {
        // Fuera del callback para no bloquear a supabase-js
        setTimeout(() => void recargarYo(), 0);
      }
    });
    return () => {
      activo = false;
      data.subscription.unsubscribe();
    };
  }, [recargarYo]);

  const salir = useCallback(async () => {
    await supabase.auth.signOut();
    setYo(null);
  }, []);

  return (
    <Contexto.Provider value={{ cargando, sesion, yo, errorYo, recargarYo, salir }}>
      {children}
    </Contexto.Provider>
  );
}

export function useSesion(): EstadoSesion {
  const c = useContext(Contexto);
  if (!c) throw new Error("useSesion fuera de ProveedorSesion");
  return c;
}
