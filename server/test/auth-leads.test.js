// Tests del login, los roles y los leads.
// Usamos pg-mem: un PostgreSQL de mentira en memoria, así no hace falta una base de datos real.
import { describe, it, expect, beforeAll, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import request, { ORIGIN } from './helpers/request.js';
import supertest from 'supertest';
import bcrypt from 'bcryptjs';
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

const cookies = {};

// Inicia sesión y devuelve la cookie de sesión tal y como la mandaría el navegador
async function loginAs(email) {
  const res = await request(app).post('/api/auth/login').send({ email, password: PASSWORD });
  return res.headers['set-cookie'][0].split(';')[0];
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
  cookies.ana = await loginAs('ana@leadradar.es');
  cookies.luis = await loginAs('luis@leadradar.es');
  cookies.marta = await loginAs('marta@leadradar.es');
});

const auth = (who) => ({ Cookie: cookies[who] });

describe('POST /api/auth/login', () => {
  it('con datos correctos devuelve el usuario (sin contraseña ni token en el cuerpo)', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: '  ANA@leadradar.es ', password: PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ user: { id: 1, name: 'Ana', email: 'ana@leadradar.es', role: 'comercial' } });
  });

  it('la sesión va en una cookie HttpOnly, Secure, SameSite=Lax y __Host-', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'luis@leadradar.es', password: PASSWORD });
    const cookie = res.headers['set-cookie'][0];
    expect(cookie).toMatch(/^__Host-sid=[A-Za-z0-9_-]{43};/);
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('Secure');
    expect(cookie).toContain('SameSite=Lax');
    expect(cookie).toContain('Path=/');
  });

  it('en la base de datos solo se guarda el hash de la sesión, no la cookie', async () => {
    const token = cookies.ana.split('=')[1];
    const { rows } = await pool.query('SELECT token_hash FROM sessions');
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.map((r) => r.token_hash)).not.toContain(token);
  });

  it('campos de más en el login → 400', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ana@leadradar.es', password: PASSWORD, role: 'jefe' });
    expect(res.status).toBe(400);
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

describe('Protección con sesión', () => {
  it('sin sesión → 401', async () => {
    const res = await request(app).get('/api/leads');
    expect(res.status).toBe(401);
  });

  it('cookie inventada → 401', async () => {
    const res = await request(app).get('/api/leads').set('Cookie', `__Host-sid=${'a'.repeat(43)}`);
    expect(res.status).toBe(401);
  });

  it('el token antiguo de la cabecera Authorization ya no sirve → 401', async () => {
    const res = await request(app).get('/api/leads').set('Authorization', 'Bearer algo');
    expect(res.status).toBe(401);
  });

  it('tras 30 min sin actividad la sesión caduca → 401', async () => {
    const cookie = await loginAs('luis@leadradar.es');
    await pool.query(`UPDATE sessions SET last_seen_at = $1`, [new Date(Date.now() - 31 * 60 * 1000)]);
    const res = await request(app).get('/api/auth/me').set('Cookie', cookie);
    expect(res.status).toBe(401);
    // Volvemos a abrir las sesiones del resto de tests
    cookies.ana = await loginAs('ana@leadradar.es');
    cookies.luis = await loginAs('luis@leadradar.es');
    cookies.marta = await loginAs('marta@leadradar.es');
  });

  it('cerrar sesión la borra en el servidor: la misma cookie ya da 401', async () => {
    const cookie = await loginAs('ana@leadradar.es');
    const out = await request(app).post('/api/auth/logout').set('Cookie', cookie);
    expect(out.status).toBe(204);
    expect(out.headers['set-cookie'][0]).toMatch(/^__Host-sid=;/);
    const res = await request(app).get('/api/auth/me').set('Cookie', cookie);
    expect(res.status).toBe(401);
  });

  it('una petición que cambia datos desde otra web → 403 (CSRF)', async () => {
    const res = await request(app)
      .post('/api/leads')
      .set(auth('ana'))
      .set('Origin', 'https://web-mala.com')
      .send({ domain: 'gestoria-benesol.example' });
    expect(res.status).toBe(403);
  });

  it('una petición que cambia datos sin Origin ni Referer → 403 (CSRF)', async () => {
    // supertest "a secas": no añade el Origin de nuestra web
    const res = await supertest(app)
      .post('/api/leads')
      .set(auth('ana'))
      .send({ domain: 'gestoria-benesol.example' });
    expect(res.status).toBe(403);
  });

  it('sin Origin pero con un Referer de nuestra web → se acepta', async () => {
    // Sesión nueva para no cerrar la que usan los demás tests
    const cookie = await loginAs('luis@leadradar.es');
    const res = await supertest(app)
      .post('/api/auth/logout')
      .set('Cookie', cookie)
      .set('Referer', `${ORIGIN}/mis-leads`);
    expect(res.status).toBe(204);
  });

  it('sin Origin y con un Referer de otra web → 403', async () => {
    const res = await supertest(app)
      .post('/api/leads')
      .set(auth('luis'))
      .set('Referer', 'https://web-mala.com/pagina');
    expect(res.status).toBe(403);
  });

  it('las respuestas de la API no se guardan en caché', async () => {
    const res = await request(app).get('/api/auth/me').set(auth('luis'));
    expect(res.headers['cache-control']).toBe('no-store');
  });

  it('GET /api/auth/me devuelve quién soy', async () => {
    const res = await request(app).get('/api/auth/me').set(auth('luis'));
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ name: 'Luis', role: 'comercial' });
  });

  it('las rutas públicas siguen sin pedir token', async () => {
    const res = await request(app).get('/api/companies/gestoria-benesol.example');
    expect(res.status).toBe(200);
  });
});

describe('Leads de cada comercial', () => {
  let leadId;

  it('Ana guarda una empresa → 201 con los datos de la empresa', async () => {
    const res = await request(app)
      .post('/api/leads')
      .set(auth('ana'))
      .send({ domain: 'https://www.gestoria-benesol.example', note: 'Llamar el lunes' });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      domain: 'gestoria-benesol.example',
      status: 'pendiente',
      note: 'Llamar el lunes',
      company: { name: 'Gestoría Benesol S.A.', expected_value_eur: 15847 },
    });
    leadId = res.body.id;
  });

  it('guardarla dos veces → 409', async () => {
    const res = await request(app).post('/api/leads').set(auth('ana')).send({ domain: 'gestoria-benesol.example' });
    expect(res.status).toBe(409);
  });

  it('dominio no válido → 400 y empresa que no existe → 404', async () => {
    const bad = await request(app).post('/api/leads').set(auth('ana')).send({ domain: 'localhost' });
    const missing = await request(app).post('/api/leads').set(auth('ana')).send({ domain: 'no-existe.es' });
    expect(bad.status).toBe(400);
    expect(missing.status).toBe(404);
  });

  it('la empresa es exclusiva: si la lleva Ana, Luis no puede guardarla → 409 con su nombre', async () => {
    const res = await request(app).post('/api/leads').set(auth('luis')).send({ domain: 'gestoria-benesol.example' });
    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: 'Esta empresa ya la lleva Ana' });
  });

  it('cada comercial solo ve los suyos', async () => {
    await request(app).post('/api/leads').set(auth('luis')).send({ domain: 'panificadora-viter.example' });
    const ana = await request(app).get('/api/leads').set(auth('ana'));
    const luis = await request(app).get('/api/leads').set(auth('luis'));
    expect(ana.body.map((l) => l.domain)).toEqual(['gestoria-benesol.example']);
    expect(luis.body.map((l) => l.domain)).toEqual(['panificadora-viter.example']);
  });

  it('Ana cambia el estado y la nota de su lead', async () => {
    const res = await request(app)
      .patch(`/api/leads/${leadId}`)
      .set(auth('ana'))
      .send({ status: 'llamado', note: 'Interesados en marzo' });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'llamado', note: 'Interesados en marzo' });
  });

  describe('Quién lleva la empresa: GET /api/companies/:domain/owner', () => {
    it('sin sesión → 401', async () => {
      const res = await request(app).get('/api/companies/gestoria-benesol.example/owner');
      expect(res.status).toBe(401);
    });

    it('Luis ve que la lleva Ana y en qué estado, pero no su nota', async () => {
      const res = await request(app).get('/api/companies/gestoria-benesol.example/owner').set(auth('luis'));
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ owner: { name: 'Ana', status: 'llamado', mine: false } });
    });

    it('Ana ve que es suya', async () => {
      const res = await request(app).get('/api/companies/WWW.Gestoria-Benesol.EXAMPLE/owner').set(auth('ana'));
      expect(res.body.owner).toMatchObject({ name: 'Ana', mine: true });
    });

    it('empresa libre → owner null; dominio no válido → 400', async () => {
      const free = await request(app).get('/api/companies/academia-dobedra.example/owner').set(auth('ana'));
      const bad = await request(app).get('/api/companies/localhost/owner').set(auth('ana'));
      expect(free.body).toEqual({ owner: null });
      expect(bad.status).toBe(400);
    });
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

  it('campos de más al guardar o editar → 400', async () => {
    const add = await request(app).post('/api/leads').set(auth('ana')).send({ domain: 'panificadora-viter.example', user_id: 2 });
    const edit = await request(app).patch(`/api/leads/${leadId}`).set(auth('ana')).send({ status: 'llamado', user_id: 2 });
    expect(add.status).toBe(400);
    expect(edit.status).toBe(400);
  });

  it('paginación: ?limit enorme da como mucho 100 y ?limit raro → 400', async () => {
    const big = await request(app).get('/api/leads?limit=100000').set(auth('luis'));
    const one = await request(app).get('/api/leads?limit=1').set(auth('luis'));
    const bad = await request(app).get('/api/leads?limit=abc').set(auth('luis'));
    expect(big.status).toBe(200);
    expect(one.body).toHaveLength(1);
    expect(bad.status).toBe(400);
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
    expect(res.body).toHaveLength(2);
    const owners = res.body.map((l) => l.user.name).sort();
    expect(owners).toEqual(['Ana', 'Luis']);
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

  it('al borrarla, la empresa queda libre para otro comercial', async () => {
    const owner = await request(app).get('/api/companies/gestoria-benesol.example/owner').set(auth('luis'));
    expect(owner.body).toEqual({ owner: null });
    const res = await request(app).post('/api/leads').set(auth('luis')).send({ domain: 'gestoria-benesol.example' });
    expect(res.status).toBe(201);
    await request(app).delete(`/api/leads/${res.body.id}`).set(auth('luis'));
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

  it('si intenta mandar role: jefe → 400 y no se crea nada', async () => {
    const res = await request(app)
      .post('/api/team/users')
      .set(auth('marta'))
      .send({ name: 'Intruso', email: 'intruso@leadradar.es', password: 'otra-contraseña-larga', role: 'jefe' });
    expect(res.status).toBe(400);
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'intruso@leadradar.es', password: 'otra-contraseña-larga' });
    expect(login.status).toBe(401);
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
    expect(byName).toEqual({ Ana: 0, Luis: 1, 'Pedro Nuevo': 0 });
    expect(JSON.stringify(res.body)).not.toContain('password');
  });
});

describe('Rutas privadas y registros (checklist de Ciber)', () => {
  it.each([
    ['get', '/api/auth/me'],
    ['get', '/api/leads'],
    ['post', '/api/leads'],
    ['patch', '/api/leads/1'],
    ['delete', '/api/leads/1'],
    ['get', '/api/team/leads'],
    ['get', '/api/team/users'],
    ['post', '/api/team/users'],
  ])('%s %s sin sesión → 401', async (method, path) => {
    const res = await request(app)[method](path);
    expect(res.status).toBe(401);
  });

  it('el login queda registrado, sin contraseña, email ni cookie', async () => {
    const spy = vi.spyOn(console, 'log').mockImplementation(() => {});
    await request(app).post('/api/auth/login').send({ email: 'luis@leadradar.es', password: 'una-mal-escrita' });
    const ok = await request(app).post('/api/auth/login').send({ email: 'luis@leadradar.es', password: PASSWORD });
    const logs = spy.mock.calls.map((c) => c.join(' ')).join('\n');
    spy.mockRestore();

    expect(logs).toContain('"evento":"login_fallido"');
    expect(logs).toContain('"evento":"login_ok"');
    expect(logs).not.toContain(PASSWORD);
    expect(logs).not.toContain('una-mal-escrita');
    expect(logs).not.toContain('luis@leadradar.es');
    expect(logs).not.toContain(ok.headers['set-cookie'][0].split(';')[0].split('=')[1]);
  });
});

// Sin cifras exactas: solo comprobamos la forma, los filtros y el orden
describe('GET /api/companies (listado)', () => {
  // El listado pide sesión: entramos como Ana (sesión propia, para no depender de otros tests)
  let cookie;
  // Otra IP (trust proxy): este archivo hace más de 100 peticiones y gastaría el cupo por minuto
  const get = (url) => request(app).get(url).set('Cookie', cookie).set('X-Forwarded-For', '10.0.0.2');
  beforeAll(async () => {
    cookie = await loginAs('ana@leadradar.es');
  });

  it('sin sesión → 401', async () => {
    const res = await request(app).get('/api/companies');
    expect(res.status).toBe(401);
  });

  it('sin parámetros → 200 con { total, items }, 20 por página como mucho', async () => {
    const res = await get('/api/companies');
    expect(res.status).toBe(200);
    expect(res.body.total).toBeGreaterThan(0);
    expect(res.body.items.length).toBeLessThanOrEqual(20);
  });

  it('aplica los filtros y ordena de mayor a menor', async () => {
    const res = await get(
      '/api/companies?province=28&sector=&plan=&minProb=0.5&sort=purchase_probability&limit=50',
    );
    expect(res.status).toBe(200);
    expect(res.body.items.length).toBeLessThanOrEqual(50);
    for (const company of res.body.items) {
      expect(company.province_code).toBe('28');
      expect(company.purchase_probability).toBeGreaterThanOrEqual(0.5);
    }
    for (let i = 1; i < res.body.items.length; i++) {
      expect(res.body.items[i - 1].purchase_probability).toBeGreaterThanOrEqual(
        res.body.items[i].purchase_probability,
      );
    }
  });

  it('no incluye empresas no objetivo', async () => {
    const res = await get('/api/companies?province=29&limit=100');
    expect(res.body.items.map((company) => company.domain)).not.toContain('academia-dobedra.example');
  });

  it('cada empresa dice quién la lleva (nombre y estado, sin nota)', async () => {
    const res = await get('/api/companies?province=46&sort=purchase_probability&limit=20');
    const viter = res.body.items.find((company) => company.domain === 'panificadora-viter.example');
    expect(viter.owner).toEqual({ name: 'Luis', status: 'pendiente', mine: false });
    const free = res.body.items.filter((company) => company.domain !== 'panificadora-viter.example');
    expect(free.every((company) => company.owner === null)).toBe(true);
  });

  it('el total no cambia al pasar de página', async () => {
    const page1 = await get('/api/companies?limit=20&offset=0');
    const page2 = await get('/api/companies?limit=20&offset=20');
    expect(page2.body.total).toBe(page1.body.total);
    expect(page2.body.items[0].domain).not.toBe(page1.body.items[0].domain);
  });

  it('provincia sin empresas → total 0 y lista vacía', async () => {
    const res = await get('/api/companies?province=99');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ total: 0, items: [] });
  });

  it.each([
    ['parámetro desconocido', 'foo=1'],
    ['provincia mal', 'province=abc'],
    ['sector que no existe', 'sector=piratas'],
    ['plan que no existe', 'plan=plan_9'],
    ['minProb > 1', 'minProb=1.5'],
    ['minProb negativa', 'minProb=-0.1'],
    ['minProb no numérica', 'minProb=mucha'],
    ['sort que no existe', 'sort=name'],
    ['sort heredado de Object', 'sort=constructor'],
    ['limit no permitido', 'limit=30'],
    ['limit por encima de 100', 'limit=1000'],
    ['offset negativo', 'offset=-1'],
    ['parámetro repetido', 'sector=retail&sector=sanidad'],
  ])('%s (?%s) → 400', async (_, qs) => {
    const res = await get(`/api/companies?${qs}`);
    expect(res.status).toBe(400);
    expect(res.body.error).toBeTruthy();
  });
});
