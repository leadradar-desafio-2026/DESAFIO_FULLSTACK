// Comprueba el token de sesión que manda el front en la cabecera:
//   Authorization: Bearer <token>
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { httpError } from '../utils/httpError.js';

export function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    throw httpError(401, 'Inicia sesión para continuar');
  }

  try {
    // algorithms fijo: así nadie puede colar un token "sin firma" (alg: none)
    const payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
    req.user = { id: Number(payload.sub), role: payload.role, name: payload.name };
  } catch {
    throw httpError(401, 'Sesión caducada o no válida. Vuelve a iniciar sesión');
  }
  next();
}

// Úsalo después de requireAuth:  requireRole('jefe')
export function requireRole(role) {
  return (req, res, next) => {
    if (req.user?.role !== role) {
      throw httpError(403, 'No tienes permiso para ver esto');
    }
    next();
  };
}
