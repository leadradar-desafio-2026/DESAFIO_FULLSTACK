/* Busca la empresa en el mock. Cuando Data tenga su API,
solo cambiará este archivo */
import { readFile } from 'node:fs/promises';

// Ruta del mock relativa a ESTE archivo (no a la carpeta desde donde se arranca node)
const MOCK_FILE = new URL('../mock/companies.json', import.meta.url);

// Caché en memoria: el JSON se lee una sola vez
let companies;

async function loadCompanies() {
  // TODO API de Data: cuando esté lista, pedir aquí las empresas con fetch
  // a config.dataApiUrl (y config.dataApiKey) en vez de leer el mock.
  if (!companies) {
    companies = JSON.parse(await readFile(MOCK_FILE, 'utf8'));
  }
  return companies;
}

export async function findCompanyByDomain(domain) {
  const all = await loadCompanies();
  return all.find((company) => company.domain === domain) ?? null;
}

export async function getAllCompanies() {
  return loadCompanies();
}
