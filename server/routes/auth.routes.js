import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { config } from '../config.js';
import { login, logout, me } from '../controllers/auth.controller.js';
import { requireAuth } from '../middlewares/auth.js';
import { securityLog } from '../utils/securityLog.js';

const router = Router();

// Contra la fuerza bruta (guía de Ciber, tema 4): pocos intentos fallidos cada 15 min,
// contados por IP y también por cuenta (email), por si el atacante cambia de IP.
const WINDOW = 15 * 60 * 1000;
const common = {
  windowMs: WINDOW,
  limit: config.loginMaxAttempts,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (req, res) => {
    securityLog(req, 'limite_superado', { estado: 429 });
    res.status(429).json({ error: 'Demasiados intentos. Espera 15 minutos.' });
  },
};

const loginLimiterByIp = rateLimit(common);
const loginLimiterByAccount = rateLimit({
  ...common,
  keyGenerator: (req) => {
    const email = req.body?.email;
    return typeof email === 'string' ? `cuenta:${email.trim().toLowerCase().slice(0, 254)}` : 'cuenta:-';
  },
});

router.post('/auth/login', loginLimiterByIp, loginLimiterByAccount, login);
router.post('/auth/logout', logout);
router.get('/auth/me', requireAuth, me);

export default router;
