// Crea las tablas y los usuarios de la demo.  Uso:  npm run db:setup
// La contraseña de los usuarios de la demo se lee de DEMO_PASSWORD (.env), nunca va en el código.
import { readFile } from 'node:fs/promises';
import bcrypt from 'bcryptjs';
import { pool } from './pool.js';

const DEMO_USERS = [
  { name: 'Ana Comercial', email: 'ana@leadradar.es', role: 'comercial' },
  { name: 'Luis Comercial', email: 'luis@leadradar.es', role: 'comercial' },
  { name: 'Marta Jefa', email: 'marta@leadradar.es', role: 'jefe' },
];

const password = process.env.DEMO_PASSWORD;
if (!password || password.length < 10) {
  console.error('Pon DEMO_PASSWORD en el .env (mínimo 10 caracteres)');
  process.exit(1);
}

const schema = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');
await pool.query(schema);

const hash = await bcrypt.hash(password, 12);
for (const user of DEMO_USERS) {
  await pool.query(
    `INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4)
     ON CONFLICT (email) DO UPDATE SET name = $1, password_hash = $3, role = $4`,
    [user.name, user.email, hash, user.role],
  );
}

console.log(`Tablas listas y ${DEMO_USERS.length} usuarios de la demo creados.`);
await pool.end();
