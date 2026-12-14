import { Router } from 'express';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import {
  listMyLeads,
  addLead,
  editLead,
  removeLead,
  listTeamLeads,
} from '../controllers/leads.controller.js';

const router = Router();

// Todo lo de leads necesita sesión iniciada
router.get('/leads', requireAuth, listMyLeads);
router.post('/leads', requireAuth, addLead);
router.patch('/leads/:id', requireAuth, editLead);
router.delete('/leads/:id', requireAuth, removeLead);

// Solo el jefe de comerciales
router.get('/team/leads', requireAuth, requireRole('jefe'), listTeamLeads);

export default router;
