// Tests de las rutas de la API: se llama a la app de verdad con Supertest,
// sin arrancar el servidor ni abrir ningún puerto.
import { describe, it, expect } from 'vitest';
import request from './helpers/request.js';
import app from '../app.js';

describe('GET /api/health', () => {
  it('responde 200 con status ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});

describe('GET /api/companies/:domain', () => {
  it('empresa objetivo → 200 con la ficha completa', async () => {
    const res = await request(app).get('/api/companies/talleres-norte.es');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      domain: 'talleres-norte.es',
      name: 'Talleres Norte S.L.',
      is_target: true,
      purchase_probability: 0.78,
      recommended_plan: 'plan_2_enterprise',
      expected_value_eur: 11367,
    });
    expect(res.body.top_reasons.length).toBeGreaterThan(0);
    expect(res.body.sales_tip).toBeTruthy();
  });

  it('limpia mayúsculas y www. antes de buscar', async () => {
    const res = await request(app).get('/api/companies/WWW.Talleres-Norte.ES');
    expect(res.status).toBe(200);
    expect(res.body.domain).toBe('talleres-norte.es');
  });

  it('empresa no objetivo → 200 sin plan', async () => {
    const res = await request(app).get('/api/companies/papeleria-sol.es');
    expect(res.status).toBe(200);
    expect(res.body.is_target).toBe(false);
    expect(res.body.recommended_plan).toBeNull();
  });

  it('dominio que no existe → 404 "Empresa no encontrada"', async () => {
    const res = await request(app).get('/api/companies/no-existe.es');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Empresa no encontrada' });
  });

  it.each(['hola', 'localhost', '192.168.1.1', 'impresora.local'])(
    '"%s" → 400 "Dominio no válido"',
    async (domain) => {
      const res = await request(app).get(`/api/companies/${domain}`);
      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: 'Dominio no válido' });
    },
  );
});

describe('GET /api/provinces', () => {
  it('devuelve los totales de las 8 provincias con empresas objetivo', async () => {
    const res = await request(app).get('/api/provinces');
    expect(res.status).toBe(200);
    expect(Object.keys(res.body)).toHaveLength(8);
    expect(res.body['46']).toEqual({ companies: 1, expectedValue: 14999 });
  });

  it('no incluye provincias que solo tienen empresas no objetivo', async () => {
    const res = await request(app).get('/api/provinces');
    expect(res.body['29']).toBeUndefined(); // Málaga: Papelería Sol
  });
});

describe('GET /api/provinces/:code/companies', () => {
  it('Valencia (46) → Clínica Levante', async () => {
    const res = await request(app).get('/api/provinces/46/companies');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0]).toMatchObject({ domain: 'clinica-levante.es', expected_value_eur: 14999 });
  });

  it('provincia sin empresas objetivo → lista vacía', async () => {
    const res = await request(app).get('/api/provinces/29/companies');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it.each(['4', 'abc', '123', '%3Cscript%3E'])('código "%s" → 400', async (code) => {
    const res = await request(app).get(`/api/provinces/${code}/companies`);
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Provincia no válida' });
  });
});

describe('Errores y seguridad', () => {
  it('ruta que no existe → 404 en JSON', async () => {
    const res = await request(app).get('/api/no-existe');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Ruta no encontrada' });
  });

  it('pone las cabeceras de seguridad de helmet', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('CORS solo permite el origen configurado', async () => {
    const res = await request(app).get('/api/health').set('Origin', 'https://web-maliciosa.com');
    expect(res.headers['access-control-allow-origin']).not.toBe('https://web-maliciosa.com');
  });

  it('un JSON roto da 400 sin enseñar detalles internos', async () => {
    const res = await request(app)
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{roto');
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Petición no válida' });
  });
});
