// Dice que existe la dirección /companies/:domain
import { Router } from 'express';
import { getCompany } from '../controllers/companies.controller.js';

const router = Router();

router.get('/companies/:domain', getCompany);

export default router;
