// Tests del login, los roles y los leads.
// Usamos pg-mem: un PostgreSQL de mentira en memoria, así no hace falta una base de datos real.
import { describe, it, expect, beforeAll, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { newDb } from 'pg-mem';

const PASSWORD = 'contraseña-de-prueba';

// Sustituye la conexión real por la base de datos en memoria
vi.mock('../db/pool.js', () => {
  const db = newDb();
  // pg-mem no trae length(): la registramos para que el CHECK de la nota funcione
  db.public.registerFunction({
    name: 'length',
    args: ['text'],
    returns: 'integer',
    implementation: (text) => text.length,
  });
  db.public.none(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'));
  const { Pool } = db.adapters.createPg();
  return { pool: new Pool() };
});

const { pool } = await import('../db/pool.js');
const { default: app } = await import('../app.js');

const tokens = {};

async function loginAs(email) {
  const res = await request(app).post('/api/auth/login').send({ email, password: PASSWORD });
  return res.body.token;
}

beforeAll(async () => {
  const hash = await bcrypt.hash(PASSWORD, 4);
  await pool.query(
    `INSERT INTO users (name, email, password_hash, role) VALUES
     ('Ana', 'ana@leadradar.es', $1, 'comercial'),
     ('Luis', 'luis@leadradar.es', $1, 'comercial'),
     ('Marta', 'marta@leadradar.es', $1, 'jefe')`,
    [hash],
  );
  tokens.ana = await loginAs('ana@leadradar.es');
  tokens.luis = await loginAs('luis@leadradar.es');
  tokens.marta = await loginAs('marta@leadradar.es');
});

const auth = (who) => ({ Authorization: `Bearer ${tokens[who]}` });

describe('POST /api/auth/login', () => {
  it('con datos correctos devuelve el token y el usuario sin la contraseña', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: '  ANA@leadradar.es ', password: PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user).toEqual({ id: 1, name: 'Ana', email: 'ana@leadradar.es', role: 'comercial' });
    expect(JSON.stringify(res.body)).not.toContain('password');
  });

  it('el token lleva el rol y caduca', async () => {
    const payload = jwt.decode(tokens.marta);
    expect(payload.role).toBe('jefe');
    expect(payload.exp).toBeGreaterThan(payload.iat);
  });

  it('contraseña mal y email inexistente dan el mismo error (no se puede adivinar quién existe)', async () => {
    const wrong = await request(app).post('/api/auth/login').send({ email: 'ana@leadradar.es', password: 'mal' });
    const ghost = await request(app).post('/api/auth/login').send({ email: 'nadie@leadradar.es', password: 'mal' });
    expect(wrong.status).toBe(401);
    expect(ghost.status).toBe(401);
    expect(wrong.body).toEqual(ghost.body);
  });

  it('sin email o contraseña → 400', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'ana@leadradar.es' });
    expect(res.status).toBe(400);
  });
});

describe('Protección con token', () => {
  it('sin token → 401', async () => {
    const res = await request(app).get('/api/leads');
    expect(res.status).toBe(401);
  });

  it('token inventado o manipulado → 401', async () => {
    const fake = jwt.sign({ role: 'jefe' }, 'otra-clave', { subject: '1' });
    const res = await request(app).get('/api/leads').set('Authorization', `Bearer ${fake}`);
    expect(res.status).toBe(401);
  });

  it('token "sin firma" (alg none) → 401', async () => {
    const unsigned = jwt.sign({ role: 'jefe' }, null, { algorithm: 'none', subject: '3' });
    const res = await request(app).get('/api/team/leads').set('Authorization', `Bearer ${unsigned}`);
    expect(res.status).toBe(401);
  });

  it('GET /api/auth/me devuelve quién soy', async () => {
    const res = await request(app).get('/api/auth/me').set(auth('luis'));
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ name: 'Luis', role: 'comercial' });
  });

  it('las rutas públicas siguen sin pedir token', async () => {
    const res = await request(app).get('/api/companies/talleres-norte.es');
    expect(res.status).toBe(200);
  });
});

describe('Leads de cada comercial', () => {
  let leadId;

  it('Ana guarda una empresa → 201 con los datos de la empresa', async () => {
    const res = await request(app)
      .post('/api/leads')
      .set(auth('ana'))
      .send({ domain: 'https://www.talleres-norte.es', note: 'Llamar el lunes' });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      domain: 'talleres-norte.es',
      status: 'pendiente',
      note: 'Llamar el lunes',
      company: { name: 'Talleres Norte S.L.', expected_value_eur: 11367 },
    });
    leadId = res.body.id;
  });

  it('guardarla dos veces → 409', async () => {
    const res = await request(app).post('/api/leads').set(auth('ana')).send({ domain: 'talleres-norte.es' });
    expect(res.status).toBe(409);
  });

  it('dominio no válido → 400 y empresa que no existe → 404', async () => {
    const bad = await request(app).post('/api/leads').set(auth('ana')).send({ domain: 'localhost' });
    const missing = await request(app).post('/api/leads').set(auth('ana')).send({ domain: 'no-existe.es' });
    expect(bad.status).toBe(400);
    expect(missing.status).toBe(404);
  });

  it('Luis puede guardar la misma empresa (cada uno tiene sus leads)', async () => {
    const res = await request(app).post('/api/leads').set(auth('luis')).send({ domain: 'talleres-norte.es' });
    expect(res.status).toBe(201);
  });

  it('cada comercial solo ve los suyos', async () => {
    await request(app).post('/api/leads').set(auth('luis')).send({ domain: 'clinica-levante.es' });
    const ana = await request(app).get('/api/leads').set(auth('ana'));
    const luis = await request(app).get('/api/leads').set(auth('luis'));
    expect(ana.body.map((l) => l.domain)).toEqual(['talleres-norte.es']);
    expect(luis.body).toHaveLength(2);
  });

  it('Ana cambia el estado y la nota de su lead', async () => {
    const res = await request(app)
      .patch(`/api/leads/${leadId}`)
      .set(auth('ana'))
      .send({ status: 'llamado', note: 'Interesados en marzo' });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'llamado', note: 'Interesados en marzo' });
  });

  it('estado inventado → 400', async () => {
    const res = await request(app).patch(`/api/leads/${leadId}`).set(auth('ana')).send({ status: 'vendido' });
    expect(res.status).toBe(400);
  });

  it('Luis NO puede cambiar ni borrar el lead de Ana → 404', async () => {
    const edit = await request(app).patch(`/api/leads/${leadId}`).set(auth('luis')).send({ status: 'descartado' });
    const del = await request(app).delete(`/api/leads/${leadId}`).set(auth('luis'));
    expect(edit.status).toBe(404);
    expect(del.status).toBe(404);
  });

  it('id raro → 400', async () => {
    const res = await request(app).delete('/api/leads/abc').set(auth('ana'));
    expect(res.status).toBe(400);
  });
});

describe('Vista del jefe: GET /api/team/leads', () => {
  it('un comercial no puede verla → 403', async () => {
    const res = await request(app).get('/api/team/leads').set(auth('ana'));
    expect(res.status).toBe(403);
  });

  it('el jefe ve los leads de todos con el nombre del comercial', async () => {
    const res = await request(app).get('/api/team/leads').set(auth('marta'));
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(3);
    const owners = res.body.map((l) => l.user.name).sort();
    expect(owners).toEqual(['Ana', 'Luis', 'Luis']);
    expect(res.body[0].company).toBeTruthy();
  });
});

describe('Borrar', () => {
  it('Ana borra su lead → 204 y ya no aparece', async () => {
    const list = await request(app).get('/api/leads').set(auth('ana'));
    const res = await request(app).delete(`/api/leads/${list.body[0].id}`).set(auth('ana'));
    expect(res.status).toBe(204);
    const after = await request(app).get('/api/leads').set(auth('ana'));
    expect(after.body).toEqual([]);
  });
});

describe('El jefe da de alta comerciales: /api/team/users', () => {
  const nuevo = { name: 'Pedro Nuevo', email: 'Pedro@LeadRadar.es', password: 'una-contraseña-larga' };

  it('un comercial no puede crear usuarios ni ver la lista → 403', async () => {
    const post = await request(app).post('/api/team/users').set(auth('ana')).send(nuevo);
    const get = await request(app).get('/api/team/users').set(auth('ana'));
    expect(post.status).toBe(403);
    expect(get.status).toBe(403);
  });

  it('sin sesión → 401', async () => {
    const res = await request(app).post('/api/team/users').send(nuevo);
    expect(res.status).toBe(401);
  });

  it('el jefe crea un comercial → 201, sin devolver la contraseña', async () => {
    const res = await request(app).post('/api/team/users').set(auth('marta')).send(nuevo);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ name: 'Pedro Nuevo', email: 'pedro@leadradar.es', role: 'comercial' });
    expect(JSON.stringify(res.body)).not.toContain('password');
  });

  it('aunque mande role: jefe, siempre se crea como comercial', async () => {
    const res = await request(app)
      .post('/api/team/users')
      .set(auth('marta'))
      .send({ name: 'Intruso', email: 'intruso@leadradar.es', password: 'otra-contraseña-larga', role: 'jefe' });
    expect(res.status).toBe(201);
    expect(res.body.role).toBe('comercial');
  });

  it('el nuevo comercial puede entrar con su contraseña', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'pedro@leadradar.es', password: nuevo.password });
    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe('comercial');
  });

  it('email repetido → 409', async () => {
    const res = await request(app).post('/api/team/users').set(auth('marta')).send(nuevo);
    expect(res.status).toBe(409);
  });

  it.each([
    ['nombre vacío', { ...nuevo, name: ' ', email: 'a1@leadradar.es' }],
    ['email no válido', { ...nuevo, email: 'no-es-un-email' }],
    ['contraseña corta', { ...nuevo, email: 'a2@leadradar.es', password: 'corta' }],
    ['contraseña que no es texto', { ...nuevo, email: 'a3@leadradar.es', password: 12345678901 }],
  ])('%s → 400', async (_name, body) => {
    const res = await request(app).post('/api/team/users').set(auth('marta')).send(body);
    expect(res.status).toBe(400);
  });

  it('la lista tiene solo comerciales, con su número de leads', async () => {
    const res = await request(app).get('/api/team/users').set(auth('marta'));
    expect(res.status).toBe(200);
    const byName = Object.fromEntries(res.body.map((u) => [u.name, u.leads]));
    expect(byName).toEqual({ Ana: 0, Intruso: 0, Luis: 2, 'Pedro Nuevo': 0 });
    expect(JSON.stringify(res.body)).not.toContain('password');
  });
});
