// Consultas de la tabla users
import { pool } from '../db/pool.js';

export async function findUserByEmail(email) {
  const { rows } = await pool.query(
    'SELECT id, name, email, role, password_hash FROM users WHERE email = $1',
    [email],
  );
  return rows[0] ?? null;
}

export async function findUserById(id) {
  const { rows } = await pool.query('SELECT id, name, email, role FROM users WHERE id = $1', [id]);
  return rows[0] ?? null;
}

// Crea un usuario. Devuelve null si el email ya existe
export async function createUser({ name, email, passwordHash, role }) {
  try {
    const { rows } = await pool.query(
      `INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role, created_at`,
      [name, email, passwordHash, role],
    );
    return rows[0];
  } catch (error) {
    // 23505 = PostgreSQL dice que el email ya existe (UNIQUE)
    if (error.code === '23505') return null;
    throw error;
  }
}

// Los comerciales del equipo, con cuántos leads tiene cada uno
export async function getSalespeople({ limit, offset }) {
  const { rows } = await pool.query(
    `SELECT u.id, u.name, u.email, u.created_at, COUNT(l.id)::int AS leads
     FROM users u
     LEFT JOIN leads l ON l.user_id = u.id
     WHERE u.role = 'comercial'
     GROUP BY u.id, u.name, u.email, u.created_at
     ORDER BY u.name, u.id
     LIMIT $1 OFFSET $2`,
    [limit, offset],
  );
  return rows;
}
