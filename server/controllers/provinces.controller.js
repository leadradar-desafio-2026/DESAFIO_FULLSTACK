/* Junta companies.service y provinces.service
para dar los totales por provincia al mapa de calor */
import { getAllCompanies } from '../services/companies.service.js';
import { groupByProvince, getTopCompanies } from '../services/provinces.service.js';
import { httpError } from '../utils/httpError.js';

// Código INE de provincia: siempre 2 cifras ("08", "46"...)
const PROVINCE_CODE = /^\d{2}$/;

// GET /api/provinces
export async function getProvinces(req, res) {
  const companies = await getAllCompanies();
  res.json(groupByProvince(companies));
}

// GET /api/provinces/:code/companies
export async function getProvinceCompanies(req, res) {
  const { code } = req.params;
  if (!PROVINCE_CODE.test(code)) {
    throw httpError(400, 'Provincia no válida');
  }

  const companies = await getAllCompanies();
  res.json(getTopCompanies(companies, code));
}
