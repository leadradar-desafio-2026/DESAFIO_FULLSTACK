import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { findUserByEmail, findUserById } from '../services/users.service.js';
import { httpError } from '../utils/httpError.js';

// Hash de relleno: si el email no existe se compara igualmente,
// así la respuesta tarda lo mismo y no se puede adivinar qué emails existen
const DUMMY_HASH = bcrypt.hashSync('contraseña-de-relleno', 12);
const LOGIN_ERROR = 'Email o contraseña incorrectos';

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

// POST /api/auth/login   { email, password }
export async function login(req, res) {
  const { email, password } = req.body ?? {};
  if (typeof email !== 'string' || typeof password !== 'string' || email.length > 254 || password.length > 200) {
    throw httpError(400, 'Escribe tu email y tu contraseña');
  }

  const user = await findUserByEmail(email.trim().toLowerCase());
  const ok = await bcrypt.compare(password, user?.password_hash ?? DUMMY_HASH);
  if (!user || !ok) {
    throw httpError(401, LOGIN_ERROR);
  }

  const token = jwt.sign({ role: user.role, name: user.name }, config.jwtSecret, {
    subject: String(user.id),
    expiresIn: config.jwtExpiresIn,
    algorithm: 'HS256',
  });

  res.json({ token, user: publicUser(user) });
}

// GET /api/auth/me   → quién soy (el front lo usa al recargar la página)
export async function me(req, res) {
  const user = await findUserById(req.user.id);
  if (!user) {
    throw httpError(401, 'Sesión caducada o no válida. Vuelve a iniciar sesión');
  }
  res.json({ user: publicUser(user) });
}
