import 'dotenv/config';

export const config = {
  port: process.env.PORT || 3000,
  // Una o varias webs permitidas, separadas por comas
  corsOrigin: (process.env.CORS_ORIGIN || 'http://localhost:5173').split(',').map((o) => o.trim()),
  dataApiUrl: process.env.DATA_API_URL,
  dataApiKey: process.env.DATA_API_KEY,
  // Base de datos PostgreSQL (usuarios y leads)
  databaseUrl: process.env.DATABASE_URL,
  databaseSsl: process.env.DATABASE_SSL === 'true',
  // Clave para firmar los tokens de sesión: larga, aleatoria y solo en el .env / panel de Render
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
};
