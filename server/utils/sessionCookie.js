// Cookie de sesión según la guía de Ciber (tema 4):
// HttpOnly (JavaScript no la lee), Secure (solo HTTPS), SameSite=Lax (no viaja en peticiones
// peligrosas desde otras webs) y prefijo __Host- (solo vale para esta web, ruta /).
import { config } from '../config.js';

export const SESSION_COOKIE = '__Host-sid';

const options = { httpOnly: true, secure: true, sameSite: 'lax', path: '/' };

export function setSessionCookie(res, token) {
  res.cookie(SESSION_COOKIE, token, { ...options, maxAge: config.sessionMaxHours * 60 * 60 * 1000 });
}

export function clearSessionCookie(res) {
  res.clearCookie(SESSION_COOKIE, options);
}

// Lee la cookie de la cabecera (sin librerías: menos dependencias)
export function readSessionCookie(req) {
  for (const part of (req.headers.cookie || '').split(';')) {
    const [name, ...value] = part.trim().split('=');
    if (name === SESSION_COOKIE) {
      const token = value.join('=');
      return /^[A-Za-z0-9_-]{43}$/.test(token) ? token : null;
    }
  }
  return null;
}
