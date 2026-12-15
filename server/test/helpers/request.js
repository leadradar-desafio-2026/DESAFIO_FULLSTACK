// Igual que supertest, pero las peticiones que cambian datos (POST, PUT, PATCH, DELETE)
// llevan el Origin de nuestra web, como haría el navegador. Sin él, el back las rechaza (CSRF).
import supertest from 'supertest';

// Se lee aquí y no desde config.js para no cargar la configuración antes de que cada test ponga sus variables
export const ORIGIN = (process.env.CORS_ORIGIN || 'http://localhost:5173').split(',')[0].trim();

export default function request(app) {
  const agent = supertest(app);
  for (const method of ['post', 'put', 'patch', 'delete']) {
    const original = agent[method].bind(agent);
    agent[method] = (url) => original(url).set('Origin', ORIGIN);
  }
  return agent;
}
