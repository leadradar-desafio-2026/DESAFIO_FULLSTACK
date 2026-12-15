// Rutas del jefe de comerciales para gestionar su equipo
import { Router } from 'express';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import { listSalespeople, addSalesperson } from '../controllers/team.controller.js';

const router = Router();

router.get('/team/users', requireAuth, requireRole('jefe'), listSalespeople);
router.post('/team/users', requireAuth, requireRole('jefe'), addSalesperson);

export default router;
