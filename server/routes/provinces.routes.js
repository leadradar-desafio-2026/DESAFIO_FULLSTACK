// Dice qué direcciones existen para el mapa
import { Router } from 'express';
import { getProvinces, getProvinceCompanies } from '../controllers/provinces.controller.js';

const router = Router();

router.get('/provinces', getProvinces);
router.get('/provinces/:code/companies', getProvinceCompanies);

export default router;
