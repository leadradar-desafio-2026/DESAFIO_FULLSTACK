/* Junta companies.service y provinces.service
para dar los totales por provincia al mapa de calor */
import { getAllCompanies } from '../services/companies.service.js';
import { groupByProvince } from '../services/provinces.service.js';

// GET /api/provinces
export async function getProvinces(req, res) {
  const companies = await getAllCompanies();
  res.json(groupByProvince(companies));
}
