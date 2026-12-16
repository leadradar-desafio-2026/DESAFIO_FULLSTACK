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

// Cada empresa la lleva un solo comercial: solo se guarda si nadie la tiene.
// Devuelve null si ya la tenía alguien (él mismo u otro comercial).
export async function createLead(userId, domain, note) {
  try {
    const { rows } = await pool.query(
      `INSERT INTO leads (user_id, domain, note)
       SELECT $1::integer, $2::text, $3::text
       WHERE NOT EXISTS (SELECT 1 FROM leads WHERE domain = $2::text)
       RETURNING id, domain, status, note, created_at, updated_at`,
      [userId, domain, note],
    );
    return rows[0] ?? null;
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

// Quién lleva cada empresa: nombre y estado, nunca la nota (es privada del comercial).
// Si de antes hay dos comerciales con la misma empresa, cuenta el primero que la guardó.
export async function getOwners(domains) {
  const owners = new Map();
  if (domains.length === 0) return owners;
  // $1, $2, $3... uno por dominio (siempre como parámetros, nunca pegados al SQL)
  const placeholders = domains.map((_, i) => '$' + (i + 1)).join(', ');
  const { rows } = await pool.query(
    `SELECT l.domain, l.status, u.id AS user_id, u.name AS user_name
     FROM leads l
     JOIN users u ON u.id = l.user_id
     WHERE l.domain IN (${placeholders})
     ORDER BY l.created_at, l.id`,
    domains,
  );
  for (const row of rows) {
    if (!owners.has(row.domain)) {
      owners.set(row.domain, { userId: row.user_id, name: row.user_name, status: row.status });
    }
  }
  return owners;
}

// Lo que ve un comercial de quién lleva una empresa (sin ids ni notas)
export function ownerView(owner, userId) {
  if (!owner) return null;
  return { name: owner.name, status: owner.status, mine: owner.userId === userId };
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
