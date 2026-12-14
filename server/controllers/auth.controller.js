import bcrypt from 'bcryptjs';
import { findUserByEmail } from '../services/users.service.js';
import { createSession, deleteSession, deleteExpiredSessions } from '../services/sessions.service.js';
import { setSessionCookie, clearSessionCookie, readSessionCookie } from '../utils/sessionCookie.js';
import { onlyFields } from '../utils/validate.js';
import { securityLog } from '../utils/securityLog.js';
import { httpError } from '../utils/httpError.js';

// Hash de relleno: si el email no existe se compara igualmente,
// así la respuesta tarda lo mismo y no se puede adivinar qué emails existen
const DUMMY_HASH = bcrypt.hashSync('contraseña-de-relleno', 12);
const LOGIN_ERROR = 'Email o contraseña incorrectos';

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

// POST /api/auth/login   { email, password }  → pone la cookie de sesión y devuelve el usuario
export async function login(req, res) {
  const { email, password } = onlyFields(req.body, ['email', 'password']);
  if (typeof email !== 'string' || typeof password !== 'string' || email.length > 254 || password.length > 200) {
    throw httpError(400, 'Escribe tu email y tu contraseña');
  }

  const user = await findUserByEmail(email.trim().toLowerCase());
  const ok = await bcrypt.compare(password, user?.password_hash ?? DUMMY_HASH);
  if (!user || !ok) {
    securityLog(req, 'login_fallido', { estado: 401 });
    req.loginFailed = true; // ya registrado: que el manejador de errores no lo repita
    throw httpError(401, LOGIN_ERROR);
  }

  // Sesión nueva en cada login (si traía una anterior, se borra)
  const previous = readSessionCookie(req);
  if (previous) await deleteSession(previous);
  await deleteExpiredSessions();
  setSessionCookie(res, await createSession(user.id));

  req.user = user;
  securityLog(req, 'login_ok', { estado: 200 });
  res.json({ user: publicUser(user) });
}

// POST /api/auth/logout  → borra la sesión en el servidor y la cookie
export async function logout(req, res) {
  const token = readSessionCookie(req);
  if (token) await deleteSession(token);
  clearSessionCookie(res);
  securityLog(req, 'logout', { estado: 204 });
  res.status(204).end();
}

// GET /api/auth/me   → quién soy (el front lo usa al cargar la página)
export function me(req, res) {
  res.json({ user: publicUser(req.user) });
}
