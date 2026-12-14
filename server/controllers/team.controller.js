// Gestión del equipo: solo el jefe de comerciales llega aquí (requireRole('jefe'))
import bcrypt from 'bcryptjs';
import { createUser, getSalespeople } from '../services/users.service.js';
import { httpError } from '../utils/httpError.js';
import { onlyFields, parsePage } from '../utils/validate.js';
import { securityLog } from '../utils/securityLog.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 10;

// GET /api/team/users  → los comerciales y cuántos leads tiene cada uno
export async function listSalespeople(req, res) {
  res.json(await getSalespeople(parsePage(req.query)));
}

// POST /api/team/users  { name, email, password }  → da de alta un comercial
export async function addSalesperson(req, res) {
  const { name, email, password } = onlyFields(req.body, ['name', 'email', 'password']);

  const cleanName = typeof name === 'string' ? name.trim() : '';
  if (cleanName.length < 2 || cleanName.length > 100) {
    throw httpError(400, 'Escribe el nombre del comercial (entre 2 y 100 caracteres)');
  }

  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (cleanEmail.length > 254 || !EMAIL.test(cleanEmail)) {
    throw httpError(400, 'Email no válido');
  }

  if (typeof password !== 'string' || password.length < MIN_PASSWORD || password.length > 200) {
    throw httpError(400, `La contraseña debe tener al menos ${MIN_PASSWORD} caracteres`);
  }

  // El rol siempre es comercial: desde aquí nunca se pueden crear jefes
  const user = await createUser({
    name: cleanName,
    email: cleanEmail,
    passwordHash: await bcrypt.hash(password, 12),
    role: 'comercial',
  });
  if (!user) {
    throw httpError(409, 'Ya existe un usuario con ese email');
  }

  securityLog(req, 'alta_comercial', { estado: 201, nuevoUsuario: user.id });
  res.status(201).json(user);
}
