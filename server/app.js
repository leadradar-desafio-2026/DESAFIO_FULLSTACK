import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { rateLimit } from 'express-rate-limit';
import { config } from './config.js';
import healthRoutes from './routes/health.routes.js';
import companiesRoutes from './routes/companies.routes.js';
import provincesRoutes from './routes/provinces.routes.js';
import authRoutes from './routes/auth.routes.js';
import leadsRoutes from './routes/leads.routes.js';
import teamRoutes from './routes/team.routes.js';
import { notFound } from './middlewares/notFound.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { requestId, noStore, checkOrigin } from './middlewares/security.js';
import { securityLog } from './utils/securityLog.js';

const app = express();

// Proxies delante (Render, y Vercel si el front llama por /api): así se ve la IP real de cada usuario
app.set('trust proxy', config.trustProxy);
app.disable('x-powered-by');

app.use(requestId);
app.use(helmet());
app.use(cors({ origin: config.corsOrigin }));
app.use(
  rateLimit({
    windowMs: 60 * 1000,
    limit: 100,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (req, res) => {
      securityLog(req, 'limite_superado', { estado: 429 });
      res.status(429).json({ error: 'Demasiadas peticiones. Espera un minuto.' });
    },
  }),
);
app.use(express.json({ limit: '10kb' }));
app.use('/api', noStore, checkOrigin);

app.use('/api', healthRoutes);
app.use('/api', companiesRoutes);
app.use('/api', provincesRoutes);
app.use('/api', authRoutes);
app.use('/api', leadsRoutes);
app.use('/api', teamRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
