import 'dotenv/config';

export const config = {
  port: process.env.PORT || 3000,
  // Una o varias webs permitidas, separadas por comas (CORS y comprobación de Origin)
  corsOrigin: (process.env.CORS_ORIGIN || 'http://localhost:5173').split(',').map((o) => o.trim()),
  // Cuántos proxies hay delante: 1 = solo Render; 2 = Vercel + Render (el front llama a /api a través de Vercel)
  trustProxy: Number(process.env.TRUST_PROXY) || 1,
  // API de Data. Sin URL (o en los tests) el back usa el mock de server/mock/companies.json
  dataApiUrl: process.env.NODE_ENV === 'test' ? undefined : process.env.DATA_API_URL,
  dataApiKey: process.env.DATA_API_KEY,
  // Segundos que esperamos a la API de Data antes de usar el mock (en Render puede estar dormida)
  dataApiTimeoutMs: (Number(process.env.DATA_API_TIMEOUT_S) || 20) * 1000,
  // Cada cuánto volvemos a pedir los datos: 30 min si vienen de la API; 2 min si estamos con el mock
  dataApiRefreshMs: 30 * 60 * 1000,
  dataApiRetryMs: 2 * 60 * 1000,
  // Base de datos PostgreSQL (usuarios, sesiones y leads)
  databaseUrl: process.env.DATABASE_URL,
  databaseSsl: process.env.DATABASE_SSL === 'true',
  // Sesión: se cierra tras 30 min sin actividad y, como mucho, a las 8 h de iniciarla
  sessionIdleMinutes: 30,
  sessionMaxHours: 8,
  // Intentos fallidos de login permitidos cada 15 min (por IP y por cuenta)
  loginMaxAttempts: Number(process.env.LOGIN_MAX_ATTEMPTS) || 5,
};
