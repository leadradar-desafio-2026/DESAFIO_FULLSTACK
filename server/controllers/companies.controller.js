/* Junta domain.service, companies.service y companyList.service
y decide la respuesta (200, 400 o 404) */
import { cleanDomain } from '../services/domain.service.js';
import { findCompanyByDomain, getAllCompanies } from '../services/companies.service.js';
import {
  listCompanies as buildList,
  SECTORS,
  PLANS,
  SORT_FIELDS,
  PAGE_SIZES,
} from '../services/companyList.service.js';
import { getOwners, ownerView } from '../services/leads.service.js';
import { httpError } from '../utils/httpError.js';
import { onlyFields } from '../utils/validate.js';

const LIST_PARAMS = ['province', 'sector', 'plan', 'minProb', 'sort', 'limit', 'offset'];
const PROVINCE_CODE = /^\d{2}$/;
const PROBABILITY = /^[01](\.\d{1,4})?$/; // 0, 1, 0.5, 0.75...
const OFFSET = /^\d{1,9}$/;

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

// Un parámetro de la query: vacío o ausente → undefined; repetido (?a=1&a=2 llega como array) → 400
function param(query, name) {
  const value = query[name];
  if (value === undefined || value === '') return undefined;
  if (typeof value !== 'string') throw httpError(400, `${name} no válido`);
  return value;
}

// Comprueba que el valor (si viene) cumple la condición; si no, 400
function check(value, name, isValid) {
  if (value !== undefined && !isValid(value)) throw httpError(400, `${name} no válido`);
  return value;
}

// GET /api/companies?province=&sector=&plan=&minProb=&sort=&limit=&offset=
export async function listCompanies(req, res) {
  const query = onlyFields(req.query, LIST_PARAMS);

  const province = check(param(query, 'province'), 'province', (v) => PROVINCE_CODE.test(v));
  const sector = check(param(query, 'sector'), 'sector', (v) => SECTORS.includes(v));
  const plan = check(param(query, 'plan'), 'plan', (v) => PLANS.includes(v));
  const minProb = check(param(query, 'minProb'), 'minProb', (v) => PROBABILITY.test(v) && Number(v) <= 1);
  // Object.hasOwn y no "in": así "constructor" o "toString" no cuentan como orden válido
  const sort = check(param(query, 'sort'), 'sort', (v) => Object.hasOwn(SORT_FIELDS, v));
  const limit = check(param(query, 'limit'), 'limit', (v) => PAGE_SIZES.map(String).includes(v));
  const offset = check(param(query, 'offset'), 'offset', (v) => OFFSET.test(v));

  const companies = await getAllCompanies();
  const page = buildList(companies, {
    province,
    sector,
    plan,
    minProb: Number(minProb ?? 0),
    sort: sort ?? 'expected_value',
    limit: Number(limit ?? PAGE_SIZES[0]),
    offset: Number(offset ?? 0),
  });

  // Quién lleva cada empresa de la página (solo nombre y estado)
  const owners = await getOwners(page.items.map((company) => company.domain));
  res.json({
    ...page,
    items: page.items.map((company) => ({
      ...company,
      owner: ownerView(owners.get(company.domain), req.user.id),
    })),
  });
}
