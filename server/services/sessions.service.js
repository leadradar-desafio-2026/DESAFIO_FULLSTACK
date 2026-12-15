// Sesiones guardadas en el servidor (tabla sessions).
// La cookie lleva un identificador aleatorio de 256 bits; en la base de datos solo va su hash SHA-256.
import { randomBytes, createHash } from 'node:crypto';
import { pool } from '../db/pool.js';
import { config } from '../config.js';

const hash = (token) => createHash('sha256').update(token).digest('hex');
const minutesAgo = (min) => new Date(Date.now() - min * 60 * 1000);

// Crea una sesión nueva y devuelve el identificador que irá en la cookie
export async function createSession(userId) {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + config.sessionMaxHours * 60 * 60 * 1000);
  await pool.query('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)', [
    hash(token),
    userId,
    expiresAt,
  ]);
  return token;
}

// Devuelve el usuario de la sesión (y apunta la actividad) o null si no existe o ha caducado
export async function findSessionUser(token) {
  const { rows } = await pool.query(
    `UPDATE sessions SET last_seen_at = $2
     WHERE token_hash = $1 AND expires_at > $2 AND last_seen_at > $3
     RETURNING user_id`,
    [hash(token), new Date(), minutesAgo(config.sessionIdleMinutes)],
  );
  if (!rows[0]) return null;

  const users = await pool.query('SELECT id, name, email, role FROM users WHERE id = $1', [rows[0].user_id]);
  return users.rows[0] ?? null;
}

export async function deleteSession(token) {
  await pool.query('DELETE FROM sessions WHERE token_hash = $1', [hash(token)]);
}

// Limpieza: borra las sesiones caducadas (se llama en cada login)
export async function deleteExpiredSessions() {
  await pool.query('DELETE FROM sessions WHERE expires_at <= $1 OR last_seen_at <= $2', [
    new Date(),
    minutesAgo(config.sessionIdleMinutes),
  ]);
}
