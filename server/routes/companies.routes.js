// Dice que existen las direcciones /companies (listado) y /companies/:domain (ficha)
import { Router } from 'express';
import { getCompany, listCompanies } from '../controllers/companies.controller.js';

const router = Router();

router.get('/companies', listCompanies);
router.get('/companies/:domain', getCompany);

export default router;
