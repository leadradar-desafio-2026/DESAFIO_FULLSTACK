// Comprueba la sesión: el navegador manda la cookie __Host-sid solo, el front no toca ningún token.
// El usuario y su rol salen SIEMPRE de la base de datos, nunca de lo que mande el cliente.
import { findSessionUser } from '../services/sessions.service.js';
import { readSessionCookie } from '../utils/sessionCookie.js';
import { httpError } from '../utils/httpError.js';

export async function requireAuth(req, res, next) {
  const token = readSessionCookie(req);
  if (!token) {
    throw httpError(401, 'Inicia sesión para continuar');
  }

  const user = await findSessionUser(token);
  if (!user) {
    throw httpError(401, 'Sesión caducada o no válida. Vuelve a iniciar sesión');
  }
  req.user = user;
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
