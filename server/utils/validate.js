import { httpError } from './httpError.js';

// Rechaza el cuerpo si no es un objeto o trae campos que no esperamos (guía de Ciber, tema 6).
// Así nadie puede colar, por ejemplo, "role": "jefe".
export function onlyFields(body, allowed) {
  const data = body ?? {};
  if (typeof data !== 'object' || Array.isArray(data)) {
    throw httpError(400, 'Datos no válidos');
  }
  if (Object.keys(data).some((key) => !allowed.includes(key))) {
    throw httpError(400, 'Hay campos que no se esperan');
  }
  return data;
}

// Paginación: ?limit=  (1-100, por defecto 100)  y  ?offset=  (desde 0)
export const MAX_PAGE = 100;

export function parsePage(query) {
  const { limit, offset } = query;
  if (limit !== undefined && !/^\d{1,6}$/.test(limit)) throw httpError(400, 'limit no válido');
  if (offset !== undefined && !/^\d{1,9}$/.test(offset)) throw httpError(400, 'offset no válido');
  return {
    limit: Math.min(Math.max(Number(limit ?? MAX_PAGE), 1), MAX_PAGE),
    offset: Number(offset ?? 0),
  };
}
