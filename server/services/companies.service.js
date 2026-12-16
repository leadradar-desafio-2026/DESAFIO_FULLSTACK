/* De dónde salen las empresas: la API de Data o, si no está, el mock.
El resto del back solo usa getAllCompanies() y findCompanyByDomain(),
así que no sabe (ni le importa) de dónde vienen los datos. */
import { readFile } from 'node:fs/promises';
import { config } from '../config.js';

// Ruta del mock relativa a ESTE archivo (no a la carpeta desde donde se arranca node)
const MOCK_FILE = new URL('../mock/companies.json', import.meta.url);

// Caché en memoria
let companies = null; // la lista de empresas
let source = null; // 'api' | 'mock' | null (aún no se ha cargado)
let loadedAt = 0; // cuándo se cargó (ms)
let loading = null; // la carga en curso, para no pedir lo mismo dos veces a la vez

// Pide las empresas a la API de Data. Lanza un error si algo va mal.
async function fetchFromApi() {
  const res = await fetch(`${config.dataApiUrl}/companies`, {
    headers: { 'X-API-Key': config.dataApiKey },
    signal: AbortSignal.timeout(config.dataApiTimeoutMs),
  });
  if (!res.ok) throw new Error(`la API de Data respondió ${res.status}`);
  const body = await res.json();
  // La API devuelve { items, total }
  if (!Array.isArray(body.items) || body.items.length === 0) {
    throw new Error('la API de Data no devolvió empresas');
  }
  return body.items;
}

async function readMock() {
  return JSON.parse(await readFile(MOCK_FILE, 'utf8'));
}

// Carga los datos: primero la API; si no hay URL o falla, el mock
async function load() {
  if (config.dataApiUrl && config.dataApiKey) {
    try {
      const items = await fetchFromApi();
      if (source !== 'api') console.info(`Empresas cargadas desde la API de Data (${items.length})`);
      return { items, from: 'api' };
    } catch (err) {
      console.warn(`API de Data no disponible (${err.message}); uso el mock`);
    }
  } else if (config.dataApiUrl) {
    console.warn('Falta DATA_API_KEY; uso el mock');
  }
  // Si ya teníamos datos de la API, mejor seguir con ellos que volver al mock
  if (source === 'api') return { items: companies, from: 'api' };
  return { items: await readMock(), from: 'mock' };
}

function refresh() {
  loading ??= load()
    .then(({ items, from }) => {
      companies = items;
      source = from;
      loadedAt = Date.now();
      return companies;
    })
    .finally(() => {
      loading = null;
    });
  return loading;
}

async function loadCompanies() {
  // Primera vez: hay que esperar a tener datos
  if (!companies) return refresh();
  // Datos viejos: devolvemos los que hay y los renovamos por detrás (sin hacer esperar a nadie)
  const maxAge = source === 'api' ? config.dataApiRefreshMs : config.dataApiRetryMs;
  if (config.dataApiUrl && Date.now() - loadedAt > maxAge) refresh().catch(() => {});
  return companies;
}

export async function findCompanyByDomain(domain) {
  const all = await loadCompanies();
  return all.find((company) => company.domain === domain) ?? null;
}

export async function getAllCompanies() {
  return loadCompanies();
}

// 'api', 'mock' o null si todavía no se ha cargado nada (lo usa /api/health)
export function getDataSource() {
  return source;
}

// Solo para los tests: vacía la caché
export function resetCompaniesCache() {
  companies = null;
  source = null;
  loadedAt = 0;
  loading = null;
}
