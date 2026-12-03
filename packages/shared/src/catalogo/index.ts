import { CatalogoSchema, type Ejercicio } from "../ejercicio";
import datos from "./ejercicios.json";

/** Catálogo validado con Zod al cargarse: si una ficha está mal, falla de inmediato. */
export const CATALOGO: Ejercicio[] = CatalogoSchema.parse(datos);
