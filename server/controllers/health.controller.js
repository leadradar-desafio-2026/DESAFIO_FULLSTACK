import { getDataSource } from '../services/companies.service.js';

// data: de dónde salen las empresas ('api' = Data, 'mock' = respaldo, 'sin cargar' = aún nadie las pidió)
export function getHealth(req, res) {
  res.json({ status: 'ok', data: getDataSource() ?? 'sin cargar' });
}
