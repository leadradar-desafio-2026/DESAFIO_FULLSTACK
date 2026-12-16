// Dice que existen las direcciones /companies (listado) y /companies/:domain (ficha)
import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.js';
import { getCompany, listCompanies } from '../controllers/companies.controller.js';
import { getCompanyOwner } from '../controllers/leads.controller.js';

const router = Router();

// El listado enseña toda la base por páginas: solo con sesión (guía de Ciber, rutas privadas)
router.get('/companies', requireAuth, listCompanies);
router.get('/companies/:domain', getCompany);
// Quién lleva la empresa: nombres del equipo, así que solo con sesión
router.get('/companies/:domain/owner', requireAuth, getCompanyOwner);

export default router;
