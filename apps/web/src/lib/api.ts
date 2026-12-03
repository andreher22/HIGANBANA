import { supabase } from "./supabase";

const BASE = import.meta.env.VITE_API_URL ?? "";

export class ErrorApi extends Error {
  constructor(
    public estado: number,
    public codigo: string,
    public campos: { campo: string; mensaje: string }[] = [],
  ) {
    super(codigo);
  }
}

/** fetch a la API con el token de la sesión. Lanza ErrorApi si la respuesta no es 2xx. */
export async function apiFetch<T>(ruta: string, init: RequestInit = {}): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  const res = await fetch(`${BASE}/api${ruta}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });
  const cuerpo = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    throw new ErrorApi(res.status, cuerpo?.error ?? "error", cuerpo?.campos ?? []);
  }
  return cuerpo as T;
}

export const api = {
  get: <T>(ruta: string) => apiFetch<T>(ruta),
  post: <T>(ruta: string, cuerpo?: unknown) =>
    apiFetch<T>(ruta, { method: "POST", body: JSON.stringify(cuerpo ?? {}) }),
  patch: <T>(ruta: string, cuerpo: unknown) =>
    apiFetch<T>(ruta, { method: "PATCH", body: JSON.stringify(cuerpo) }),
  delete: <T>(ruta: string) => apiFetch<T>(ruta, { method: "DELETE" }),
};
