import type { SupabaseClient } from "@supabase/supabase-js";

export type Usuaria = { id: string; correo: string | null };

/** Lo que el middleware de sesión deja disponible en cada ruta privada. */
export type Variables = {
  usuaria: Usuaria;
  /** Cliente de Supabase con el token de la usuaria: el RLS aplica a todo lo que haga. */
  db: SupabaseClient;
};

export type AppEnv = { Variables: Variables };
