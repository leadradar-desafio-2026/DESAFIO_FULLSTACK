import { randomUUID } from 'node:crypto';
import { config } from '../config.js';
import { httpError } from '../utils/httpError.js';

// Código de seguimiento de cada petición: sale en los registros y en los errores 500
export function requestId(req, res, next) {
  req.id = randomUUID();
  res.set('X-Request-Id', req.id);
  next();
}

// Las respuestas de la API no se guardan en caché (hay datos de los comerciales)
export function noStore(req, res, next) {
  res.set('Cache-Control', 'no-store');
  next();
}

// Protección CSRF (guía de Ciber, tema 4): las peticiones que cambian datos
// solo se aceptan desde nuestras webs. Los navegadores siempre mandan Origin en ellas.
const SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS'];

export function checkOrigin(req, res, next) {
  const { origin } = req.headers;
  if (!SAFE_METHODS.includes(req.method) && origin && !config.corsOrigin.includes(origin)) {
    throw httpError(403, 'Origen no permitido');
  }
  next();
}
