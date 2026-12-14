// Consultas de la tabla leads. Siempre se filtra por user_id para que
// un comercial nunca pueda ver ni tocar los leads de otro.
import { pool } from '../db/pool.js';

export const LEAD_STATUSES = ['pendiente', 'llamado', 'interesado', 'descartado'];

export async function getLeadsByUser(userId, { limit, offset }) {
  const { rows } = await pool.query(
    `SELECT id, domain, status, note, created_at, updated_at
     FROM leads WHERE user_id = $1 ORDER BY updated_at DESC, id DESC
     LIMIT $2 OFFSET $3`,
    [userId, limit, offset],
  );
  return rows;
}

// Devuelve null si ese comercial ya tenía guardada la empresa
export async function createLead(userId, domain, note) {
  try {
    const { rows } = await pool.query(
      `INSERT INTO leads (user_id, domain, note) VALUES ($1, $2, $3)
       RETURNING id, domain, status, note, created_at, updated_at`,
      [userId, domain, note],
    );
    return rows[0];
  } catch (error) {
    // 23505 = PostgreSQL dice que ya existe (UNIQUE de user_id + domain)
    if (error.code === '23505') return null;
    throw error;
  }
}

// Solo actualiza si el lead es de ese usuario. null = no existe o no es suyo
export async function updateLead(userId, leadId, { status, note }) {
  const { rows } = await pool.query(
    `UPDATE leads
     SET status = COALESCE($3, status), note = COALESCE($4, note), updated_at = now()
     WHERE id = $1 AND user_id = $2
     RETURNING id, domain, status, note, created_at, updated_at`,
    [leadId, userId, status ?? null, note ?? null],
  );
  return rows[0] ?? null;
}

export async function deleteLead(userId, leadId) {
  const { rowCount } = await pool.query('DELETE FROM leads WHERE id = $1 AND user_id = $2', [
    leadId,
    userId,
  ]);
  return rowCount > 0;
}

// Para el jefe: todos los leads con el comercial que los guardó (JOIN de leads y users)
export async function getTeamLeads({ limit, offset }) {
  const { rows } = await pool.query(
    `SELECT l.id, l.domain, l.status, l.note, l.created_at, l.updated_at,
            u.id AS user_id, u.name AS user_name
     FROM leads l
     JOIN users u ON u.id = l.user_id
     ORDER BY l.updated_at DESC, l.id DESC
     LIMIT $1 OFFSET $2`,
    [limit, offset],
  );
  return rows.map(({ user_id, user_name, ...lead }) => ({
    ...lead,
    user: { id: user_id, name: user_name },
  }));
}
