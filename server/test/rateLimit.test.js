// Test del límite de peticiones. Va en su propio archivo porque gasta el cupo:
// Vitest carga la app de nuevo en cada archivo, así no afecta a los demás tests.
import { describe, it, expect } from 'vitest';
import request from './helpers/request.js';
import app from '../app.js';

describe('Límite de peticiones', () => {
  it('a partir de la petición 101 en un minuto responde 429', async () => {
    for (let i = 0; i < 100; i++) {
      const ok = await request(app).get('/api/health');
      expect(ok.status).toBe(200);
    }

    const res = await request(app).get('/api/health');
    expect(res.status).toBe(429);
    expect(res.body).toEqual({ error: 'Demasiadas peticiones. Espera un minuto.' });
  });

  it('cada IP tiene su propio cupo (trust proxy)', async () => {
    const res = await request(app).get('/api/health').set('X-Forwarded-For', '5.5.5.5');
    expect(res.status).toBe(200);
  });
});
