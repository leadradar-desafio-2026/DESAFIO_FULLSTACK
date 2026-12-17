// Rellena la app con un equipo comercial de demo: 15 comerciales inventados y sus leads
// cada uno, con estados, notas y fechas creíbles. Uso:  npm run db:demo
//
// - Todos los usuarios de la demo entran con DEMO_PASSWORD (.env), la misma que Ana, Luis y Marta.
// - Se puede lanzar varias veces: borra y vuelve a crear SOLO los leads de estos 15 comerciales.
//   Los leads de Ana, Luis y cualquier otro usuario no se tocan.
// - Ana, Luis y Marta (la jefa, que también vende), si tienen menos de 6 leads, reciben algunos
//   más hasta llegar a 6.
// - En total quedan 94 leads en la app (menos de 100, lo que carga de una vez la pantalla Equipo).
// - Cada empresa la lleva un solo comercial: nunca se repite un dominio que ya tenga alguien.
// - Siempre sale lo mismo (números aleatorios con semilla fija), así la demo es repetible.
import { readFile } from 'node:fs/promises';
import bcrypt from 'bcryptjs';
import { pool } from './pool.js';
import { getAllCompanies } from '../services/companies.service.js';

// Comerciales inventados, cada uno con su zona (códigos de provincia)
const DEMO_TEAM = [
  { name: 'Lucía Fernández', zone: ['28', '45', '19'] },
  { name: 'Javier Moreno', zone: ['28', '40', '05'] },
  { name: 'Carmen Ruiz', zone: ['08', '17'] },
  { name: 'Pablo Navarro', zone: ['08', '43', '25'] },
  { name: 'Elena Torres', zone: ['46', '12'] },
  { name: 'Daniel Romero', zone: ['03', '30', '02'] },
  { name: 'Marina Gil', zone: ['41', '21', '11'] },
  { name: 'Sergio Ortega', zone: ['29', '18', '04', '23', '14'] },
  { name: 'Laura Castro', zone: ['48', '20', '01', '31'] },
  { name: 'Alberto Delgado', zone: ['50', '22', '44', '26'] },
  { name: 'Nuria Molina', zone: ['15', '36', '27', '32'] },
  { name: 'Raúl Herrera', zone: ['33', '39', '24'] },
  { name: 'Irene Vidal', zone: ['07'] },
  { name: 'Marcos Santos', zone: ['35', '38'] },
  { name: 'Rocío Ramos', zone: ['47', '09', '37', '34', '49', '42', '06', '10', '13', '16'] },
];

// Usuarios que ya existen y a los que completamos hasta 6 leads.
// Marta es la jefa, pero en la demo también trabaja empresas como una comercial más.
const TOP_UP = [
  { email: 'ana@leadradar.es', zone: ['28'] },
  { email: 'luis@leadradar.es', zone: ['08', '46'] },
  { email: 'marta@leadradar.es', zone: ['28', '41', '46'] },
];
const TOP_UP_TARGET = 6;
// Leads que queremos en total en la app, contando los de todos los usuarios
const TOTAL_LEADS = 94;

const DAY = 24 * 60 * 60 * 1000;

const PLAN_NAME = {
  plan_1_business: 'Plan 1 Business',
  plan_2_enterprise: 'Plan 2 Enterprise',
  plan_3_enterprise_backup: 'Plan 3 Enterprise Backup',
  plan_4_compliance_awareness: 'Plan 4 Compliance & Awareness',
};

const WEEKDAYS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes'];

// Números aleatorios con semilla (mulberry32): mismo resultado en cada ejecución
function seededRandom(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const random = seededRandom(2026);
const pick = (list) => list[Math.floor(random() * list.length)];
const between = (min, max) => min + Math.floor(random() * (max - min + 1));

// "Lucía Fernández" → "lucia.fernandez@leadradar.es"
function emailOf(name) {
  const plain = name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
  return plain.replace(/\s+/g, '.') + '@leadradar.es';
}

// Cuanto más viejo es el lead, más avanzado suele estar
function statusFor(ageDays) {
  const r = random();
  if (ageDays < 4) return r < 0.6 ? 'pendiente' : r < 0.9 ? 'llamado' : 'interesado';
  if (ageDays < 12) {
    return r < 0.25 ? 'pendiente' : r < 0.65 ? 'llamado' : r < 0.9 ? 'interesado' : 'descartado';
  }
  return r < 0.1 ? 'pendiente' : r < 0.4 ? 'llamado' : r < 0.75 ? 'interesado' : 'descartado';
}

// Una nota creíble según el estado y los datos de la empresa
function noteFor(status, company) {
  const plan = PLAN_NAME[company.recommended_plan] ?? 'el plan recomendado';
  const day = pick(WEEKDAYS);
  const hour = pick(['9:30', '10:00', '11:30', '12:00', '16:00', '17:30']);
  const notes = {
    pendiente: [
      '',
      '',
      'Buscar en LinkedIn quién lleva IT.',
      `Llamar el ${day} por la mañana.`,
      'Preguntar si tienen copia de seguridad del correo.',
    ],
    llamado: [
      `Hablé con recepción. Me pasan con el responsable de IT el ${day}.`,
      `No contestan. Reintentar el ${day} a las ${hour}.`,
      `Le mandé el email de presentación con el PDF del ${plan}.`,
      'Contestó la gerente. Lo de IT lo lleva un informático externo; pedir su contacto.',
      `Les interesa, pero quieren verlo con el socio. Volver a llamar el ${day}.`,
    ],
    interesado: [
      `Quiere una demo de 365 Total Protection. Reunión el ${day} a las ${hour}.`,
      `El mes pasado les suplantaron a un proveedor por email. Preparar propuesta del ${plan}.`,
      `Piden presupuesto para ${company.employees} usuarios. Enviar antes del ${day}.`,
      `Muy receptivos con el backup de Microsoft 365. Mandar el caso de éxito y cerrar fecha.`,
      `Le encaja el ${plan}. Falta el visto bueno de dirección.`,
    ],
    descartado: [
      company.competitor
        ? `Ya trabajan con ${company.competitor} y tienen contrato hasta el año que viene.`
        : 'Ya tienen una solución de seguridad para el correo y están contentos.',
      'No es buen momento: están cambiando de ERP. Volver a intentarlo en marzo.',
      'Lo decide la central del grupo, no ellos.',
      'Sin presupuesto este año.',
    ],
  };
  return pick(notes[status]);
}

// Elige `count` empresas objetivo de la zona, aún libres, tirando hacia las de más valor
function pickCompanies(byProvince, allTargets, zone, count, taken) {
  const inZone = zone.flatMap((code) => byProvince.get(code) ?? []);
  const candidates = inZone.filter((c) => !taken.has(c.domain));
  // Si la zona se queda corta, se completa con las mejores de cualquier provincia
  const pool = candidates.length >= count ? candidates : [...candidates, ...allTargets];
  const chosen = [];
  // Entre las ~40 mejores libres, al azar: unas buenas, otras normales
  const top = pool.filter((c) => !taken.has(c.domain)).slice(0, Math.max(count * 3, 40));
  while (chosen.length < count && top.length > 0) {
    const [company] = top.splice(Math.floor(random() * top.length), 1);
    if (taken.has(company.domain)) continue;
    taken.add(company.domain);
    chosen.push(company);
  }
  return chosen;
}

// Inserta los leads de un comercial con fechas de las últimas 4 semanas
async function insertLeads(client, userId, companies) {
  const now = Date.now();
  for (const company of companies) {
    const ageDays = between(1, 28);
    const createdAt = new Date(now - ageDays * DAY - between(0, 8) * 60 * 60 * 1000);
    const status = statusFor(ageDays);
    const updatedAt =
      status === 'pendiente'
        ? createdAt
        : new Date(createdAt.getTime() + random() * (now - createdAt.getTime()));
    await client.query(
      `INSERT INTO leads (user_id, domain, status, note, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [userId, company.domain, status, noteFor(status, company), createdAt, updatedAt],
    );
  }
}

const password = process.env.DEMO_PASSWORD;
if (!password || password.length < 10) {
  console.error('Pon DEMO_PASSWORD en el .env (mínimo 10 caracteres)');
  process.exit(1);
}

// Las empresas, de la API de Data o del mock (lo mismo que usa el back)
const companies = await getAllCompanies();
const targets = companies
  .filter((c) => c.is_target)
  .sort((a, b) => b.expected_value_eur - a.expected_value_eur);
const byProvince = new Map();
for (const company of targets) {
  if (!byProvince.has(company.province_code)) byProvince.set(company.province_code, []);
  byProvince.get(company.province_code).push(company);
}

const schema = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');
await pool.query(schema);
const hash = await bcrypt.hash(password, 12);

const client = await pool.connect();
const summary = [];
try {
  await client.query('BEGIN');

  // 1. Los 15 comerciales (si ya existen, se actualizan nombre y contraseña)
  const team = [];
  for (const member of DEMO_TEAM) {
    const email = emailOf(member.name);
    const { rows } = await client.query(
      `INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, 'comercial')
       ON CONFLICT (email) DO UPDATE SET name = $1, password_hash = $3, role = 'comercial'
       RETURNING id`,
      [member.name, email, hash],
    );
    team.push({ ...member, email, id: rows[0].id });
  }

  // 2. Borramos solo sus leads, para poder lanzar el script otra vez sin duplicar
  await client.query('DELETE FROM leads WHERE user_id = ANY($1::int[])', [team.map((m) => m.id)]);

  // 3. Empresas que ya lleva alguien (Ana, Luis...): no se pueden repetir
  const { rows: owned } = await client.query('SELECT domain FROM leads');
  const taken = new Set(owned.map((row) => row.domain));

  // 4. Ana, Luis y Marta, hasta 6 leads (sin tocar los que ya tienen)
  for (const user of TOP_UP) {
    const { rows } = await client.query(
      `SELECT u.id, COUNT(l.id)::int AS total FROM users u
       LEFT JOIN leads l ON l.user_id = u.id
       WHERE u.email = $1 GROUP BY u.id`,
      [user.email],
    );
    if (!rows[0] || rows[0].total >= TOP_UP_TARGET) continue;
    const missing = TOP_UP_TARGET - rows[0].total;
    const chosen = pickCompanies(byProvince, targets, user.zone, missing, taken);
    await insertLeads(client, rows[0].id, chosen);
    summary.push(`${user.email.padEnd(51)} +${chosen.length} leads`);
  }

  // 5. Lo que falta hasta 94 se reparte entre los 15 comerciales, a unos más que a otros
  const { rows: countRows } = await client.query('SELECT COUNT(*)::int AS total FROM leads');
  const budget = Math.max(0, TOTAL_LEADS - countRows[0].total);
  const weights = team.map(() => between(6, 15));
  const sum = weights.reduce((a, b) => a + b, 0);
  const counts = weights.map((w) => Math.floor((w * budget) / sum));
  // El resto del redondeo, uno a uno a los de más peso
  const order = weights.map((w, i) => i).sort((a, b) => weights[b] - weights[a]);
  for (let k = 0, left = budget - counts.reduce((a, b) => a + b, 0); left > 0; k++, left--) {
    counts[order[k % order.length]]++;
  }
  for (const [i, member] of team.entries()) {
    const chosen = pickCompanies(byProvince, targets, member.zone, counts[i], taken);
    await insertLeads(client, member.id, chosen);
    summary.push(`${member.name.padEnd(18)} ${member.email.padEnd(32)} ${chosen.length} leads`);
  }

  await client.query('COMMIT');
} catch (error) {
  await client.query('ROLLBACK');
  throw error;
} finally {
  client.release();
}

console.log(summary.join('\n'));
const { rows: finalRows } = await pool.query('SELECT COUNT(*)::int AS total FROM leads');
console.log(`\nLeads en total: ${finalRows[0].total}`);
console.log(`Equipo de demo listo. Todos entran con la contraseña de DEMO_PASSWORD.`);
await pool.end();
