import app from './app.js';
import { config } from './config.js';

// Sin estas variables el login no puede funcionar: mejor no arrancar
const missing = ['DATABASE_URL', 'JWT_SECRET'].filter((name) => !process.env[name]);
if (missing.length) {
  console.error(`Faltan variables en el .env: ${missing.join(', ')}`);
  process.exit(1);
}

app.listen(config.port, () => {
  console.log(`Servidor en http://localhost:${config.port}`);
});
