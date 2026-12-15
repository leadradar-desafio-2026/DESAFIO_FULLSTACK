import 'dotenv/config';

export const config = {
  port: process.env.PORT || 3000,
  // Una o varias webs permitidas, separadas por comas (CORS y comprobación de Origin)
  corsOrigin: (process.env.CORS_ORIGIN || 'http://localhost:5173').split(',').map((o) => o.trim()),
  // Cuántos proxies hay delante: 1 = solo Render; 2 = Vercel + Render (el front llama a /api a través de Vercel)
  trustProxy: Number(process.env.TRUST_PROXY) || 1,
  dataApiUrl: process.env.DATA_API_URL,
  dataApiKey: process.env.DATA_API_KEY,
  // Base de datos PostgreSQL (usuarios, sesiones y leads)
  databaseUrl: process.env.DATABASE_URL,
  databaseSsl: process.env.DATABASE_SSL === 'true',
  // Sesión: se cierra tras 30 min sin actividad y, como mucho, a las 8 h de iniciarla
  sessionIdleMinutes: 30,
  sessionMaxHours: 8,
  // Intentos fallidos de login permitidos cada 15 min (por IP y por cuenta)
  loginMaxAttempts: Number(process.env.LOGIN_MAX_ATTEMPTS) || 5,
};
