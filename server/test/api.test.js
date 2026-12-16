// Tests de las rutas de la API: se llama a la app de verdad con Supertest,
// sin arrancar el servidor ni abrir ningún puerto.
import { describe, it, expect } from 'vitest';
import request from './helpers/request.js';
import app from '../app.js';

describe('GET /api/health', () => {
  it('responde 200 con status ok y el origen de los datos', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(['api', 'mock', 'sin cargar']).toContain(res.body.data);
  });
});

describe('GET /api/companies/:domain', () => {
  it('empresa objetivo → 200 con la ficha completa', async () => {
    const res = await request(app).get('/api/companies/gestoria-benesol.example');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      domain: 'gestoria-benesol.example',
      name: 'Gestoría Benesol S.A.',
      is_target: true,
      purchase_probability: 0.71,
      recommended_plan: 'plan_3_enterprise_backup',
      expected_value_eur: 15847,
    });
    expect(res.body.top_reasons.length).toBeGreaterThan(0);
    expect(res.body.sales_tip).toBeTruthy();
  });

  it('limpia mayúsculas y www. antes de buscar', async () => {
    const res = await request(app).get('/api/companies/WWW.Gestoria-Benesol.EXAMPLE');
    expect(res.status).toBe(200);
    expect(res.body.domain).toBe('gestoria-benesol.example');
  });

  it('empresa no objetivo → 200 sin plan', async () => {
    const res = await request(app).get('/api/companies/academia-dobedra.example');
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
  it('devuelve los totales de las provincias con empresas objetivo', async () => {
    const res = await request(app).get('/api/provinces');
    expect(res.status).toBe(200);
    expect(res.body['46'].companies).toBeGreaterThanOrEqual(1); // Valencia
    for (const totals of Object.values(res.body)) {
      expect(totals.companies).toBeGreaterThan(0);
      expect(typeof totals.expectedValue).toBe('number');
      expect(totals.qualified).toBeGreaterThanOrEqual(0);
      expect(totals.qualified).toBeLessThanOrEqual(totals.companies);
    }
  });

  it('las claves son códigos de provincia de 2 cifras', async () => {
    const res = await request(app).get('/api/provinces');
    for (const code of Object.keys(res.body)) {
      expect(code).toMatch(/^\d{2}$/);
    }
  });
});

describe('GET /api/provinces/:code/companies', () => {
  it('Valencia (46) → como mucho 5, ordenadas por valor esperado', async () => {
    const res = await request(app).get('/api/provinces/46/companies');
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body.length).toBeLessThanOrEqual(5);
    for (let i = 1; i < res.body.length; i++) {
      expect(res.body[i - 1].expected_value_eur).toBeGreaterThanOrEqual(res.body[i].expected_value_eur);
    }
  });

  it('no incluye empresas no objetivo', async () => {
    const res = await request(app).get('/api/provinces/29/companies');
    expect(res.body.map((company) => company.domain)).not.toContain('academia-dobedra.example'); // Málaga
  });

  // "99" tiene el formato correcto pero no es ninguna provincia: no depende de los datos de Data
  it('provincia sin empresas → lista vacía', async () => {
    const res = await request(app).get('/api/provinces/99/companies');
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
