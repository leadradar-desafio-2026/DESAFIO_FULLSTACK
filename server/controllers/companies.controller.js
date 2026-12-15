/* Junta domain.service y companies.service y
decide la respuesta (200, 400 o 404) */
import { cleanDomain } from '../services/domain.service.js';
import { findCompanyByDomain } from '../services/companies.service.js';
import { httpError } from '../utils/httpError.js';

// GET /api/companies/:domain
export async function getCompany(req, res) {
  const domain = cleanDomain(req.params.domain);
  if (!domain) {
    throw httpError(400, 'Dominio no válido');
  }

  const company = await findCompanyByDomain(domain);
  if (!company) {
    throw httpError(404, 'Empresa no encontrada');
  }

  res.json(company);
}
