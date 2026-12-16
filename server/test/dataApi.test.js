import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { config } from '../config.js';
import {
  getAllCompanies,
  getDataSource,
  resetCompaniesCache,
} from '../services/companies.service.js';

const FAKE = [
  { domain: 'falsa.example', name: 'Falsa S.L.', is_target: true },
];

const ok = (body) => ({
  ok: true,
  status: 200,
  json: async () => body,
});

const fail = (status) => ({
  ok: false,
  status,
  json: async () => ({ error: 'Unauthorized' }),
});

describe('Conexión con la API de Data', () => {
  const original = { ...config };

  beforeEach(() => {
    resetCompaniesCache();
    config.dataApiUrl = 'https://api-falsa.example/v1';
    config.dataApiKey = 'clave-de-prueba';
  });

  afterEach(() => {
    Object.assign(config, original);
    vi.unstubAllGlobals();
  });

  it('1. con dataApiUrl y respuesta 200 devuelve las empresas de la API y getDataSource() es "api"', async () => {
    const fetchMock = vi.fn().mockResolvedValue(ok({ items: FAKE, total: 1 }));
    vi.stubGlobal('fetch', fetchMock);

    const all = await getAllCompanies();

    expect(all).toEqual(FAKE);
    expect(getDataSource()).toBe('api');
  });

  it('2. llama a ${dataApiUrl}/companies con la cabecera X-API-Key', async () => {
    const fetchMock = vi.fn().mockResolvedValue(ok({ items: FAKE, total: 1 }));
    vi.stubGlobal('fetch', fetchMock);

    await getAllCompanies();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toContain('https://api-falsa.example/v1/companies');
    expect(options?.headers).toMatchObject({
      'X-API-Key': 'clave-de-prueba',
    });
  });

  it('3. si la API responde 401 usa el mock (5000 empresas) y getDataSource() es "mock"', async () => {
    const fetchMock = vi.fn().mockResolvedValue(fail(401));
    vi.stubGlobal('fetch', fetchMock);

    const all = await getAllCompanies();

    expect(all).toHaveLength(5000);
    expect(getDataSource()).toBe('mock');
  });

  it('4. si fetch lanza un error (API caída o timeout) usa el mock', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('Network timeout'));
    vi.stubGlobal('fetch', fetchMock);

    const all = await getAllCompanies();

    expect(all).toHaveLength(5000);
    expect(getDataSource()).toBe('mock');
  });

  it('5. sin dataApiUrl no llama a fetch y usa el mock', async () => {
    config.dataApiUrl = '';
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const all = await getAllCompanies();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(all).toHaveLength(5000);
    expect(getDataSource()).toBe('mock');
  });

  it('6. se cachea: dos llamadas a getAllCompanies() llaman a fetch una sola vez', async () => {
    const fetchMock = vi.fn().mockResolvedValue(ok({ items: FAKE, total: 1 }));
    vi.stubGlobal('fetch', fetchMock);

    const first = await getAllCompanies();
    const second = await getAllCompanies();

    expect(first).toEqual(FAKE);
    expect(second).toEqual(FAKE);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});