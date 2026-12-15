// Dice que existen las direcciones /companies (listado) y /companies/:domain (ficha)
import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.js';
import { getCompany, listCompanies } from '../controllers/companies.controller.js';

const router = Router();

// El listado enseña toda la base por páginas: solo con sesión (guía de Ciber, rutas privadas)
router.get('/companies', requireAuth, listCompanies);
router.get('/companies/:domain', getCompany);

export default router;
