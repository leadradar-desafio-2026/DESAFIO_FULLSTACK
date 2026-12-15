// Límite de intentos de login (guía de Ciber, tema 4). Va en su propio archivo para tener
// el contador a cero y el límite real de 5 intentos.
import { describe, it, expect, vi } from 'vitest';
import request from './helpers/request.js';

// Base de datos de mentira: ningún usuario existe, así todos los intentos fallan (401)
vi.mock('../db/pool.js', () => ({ pool: { query: async () => ({ rows: [] }) } }));

process.env.LOGIN_MAX_ATTEMPTS = '5';
const { default: app } = await import('../app.js');

const tryLogin = (email, ip) =>
  request(app).post('/api/auth/login').set('X-Forwarded-For', ip).send({ email, password: 'mal-mal-mal' });

describe('Límite de intentos de login', () => {
  it('por IP: el sexto intento fallido desde la misma IP → 429', async () => {
    for (let i = 0; i < 5; i++) {
      expect((await tryLogin(`persona${i}@leadradar.es`, '1.1.1.1')).status).toBe(401);
    }
    const res = await tryLogin('otra@leadradar.es', '1.1.1.1');
    expect(res.status).toBe(429);
  });

  it('por cuenta: el sexto intento contra el mismo email, aunque cambie la IP → 429', async () => {
    for (let i = 0; i < 5; i++) {
      expect((await tryLogin('victima@leadradar.es', `2.2.2.${i}`)).status).toBe(401);
    }
    const res = await tryLogin('VICTIMA@leadradar.es', '2.2.2.99');
    expect(res.status).toBe(429);
  });
});
