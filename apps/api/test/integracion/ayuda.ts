import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";

// Lee las variables de Supabase local. En CI y en local salen de `supabase status -o env`.
function variable(nombre: string): string {
  const v = process.env[nombre];
  if (!v) {
    throw new Error(
      `Falta ${nombre}. Enciende Supabase (pnpm db:start) y corre: pnpm test:integracion`,
    );
  }
  return v;
}

export const URL_SUPABASE = () => variable("SUPABASE_URL");
export const CLAVE_PUBLICA = () => variable("SUPABASE_PUBLISHABLE_KEY");
export const CLAVE_SECRETA = () => variable("SUPABASE_SECRET_KEY");

export function clienteAdmin(): SupabaseClient {
  return createClient(URL_SUPABASE(), CLAVE_SECRETA(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export type UsuariaPrueba = { id: string; correo: string; token: string; cliente: SupabaseClient };

/** Crea una usuaria confirmada e inicia sesión con la clave pública (como la web). */
export async function crearUsuaria(prefijo = "prueba"): Promise<UsuariaPrueba> {
  const correo = `${prefijo}-${randomUUID()}@higanbana.test`;
  const contrasena = `Clave-${randomUUID()}`;
  const admin = clienteAdmin();
  const { data, error } = await admin.auth.admin.createUser({
    email: correo,
    password: contrasena,
    email_confirm: true,
  });
  if (error || !data.user) throw error ?? new Error("No se creó la usuaria");

  const cliente = createClient(URL_SUPABASE(), CLAVE_PUBLICA(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const sesion = await cliente.auth.signInWithPassword({ email: correo, password: contrasena });
  if (sesion.error || !sesion.data.session) throw sesion.error ?? new Error("Sin sesión");
  return { id: data.user.id, correo, token: sesion.data.session.access_token, cliente };
}

export async function borrarUsuaria(u: UsuariaPrueba | undefined) {
  if (u) await clienteAdmin().auth.admin.deleteUser(u.id);
}
