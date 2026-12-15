// Tests del listado de empresas (services/companyList.service.js)
import { describe, it, expect } from 'vitest';
import { listCompanies } from '../services/companyList.service.js';

// Empresas de prueba: solo los campos que usa la función
function company(domain, extra = {}) {
  return {
    domain,
    name: domain,
    province_code: '28',
    sector: 'industria',
    employees: 100,
    is_target: true,
    purchase_probability: 0.5,
    recommended_plan: 'plan_1_business',
    expected_value_eur: 1000,
    top_reasons: ['no debe salir en el listado'],
    ...extra,
  };
}

const DEFAULTS = { minProb: 0, sort: 'expected_value', limit: 20, offset: 0 };

function list(companies, filters = {}) {
  return listCompanies(companies, { ...DEFAULTS, ...filters });
}

describe('listCompanies: filtros', () => {
  const companies = [
    company('madrid.es'),
    company('valencia.es', { province_code: '46' }),
    company('sanidad.es', { sector: 'sanidad' }),
    company('plan2.es', { recommended_plan: 'plan_2_enterprise' }),
    company('baja.es', { purchase_probability: 0.2 }),
    company('no-objetivo.es', { is_target: false }),
  ];
  const domains = (result) => result.items.map((c) => c.domain);

  it('sin filtros devuelve solo las empresas objetivo', () => {
    const result = list(companies);
    expect(result.total).toBe(5);
    expect(domains(result)).not.toContain('no-objetivo.es');
  });

  it('filtra por provincia', () => {
    expect(domains(list(companies, { province: '46' }))).toEqual(['valencia.es']);
  });

  it('filtra por sector', () => {
    expect(domains(list(companies, { sector: 'sanidad' }))).toEqual(['sanidad.es']);
  });

  it('filtra por plan', () => {
    expect(domains(list(companies, { plan: 'plan_2_enterprise' }))).toEqual(['plan2.es']);
  });

  it('minProb deja fuera las de menor probabilidad (y la frontera entra)', () => {
    const result = list(companies, { minProb: 0.5 });
    expect(domains(result)).not.toContain('baja.es');
    expect(domains(result)).toContain('madrid.es'); // 0.5 >= 0.5
  });

  it('combina filtros', () => {
    expect(list(companies, { province: '46', sector: 'sanidad' })).toEqual({ total: 0, items: [] });
  });

  it('solo devuelve los campos del listado', () => {
    const [first] = list(companies).items;
    expect(Object.keys(first).sort()).toEqual([
      'domain',
      'employees',
      'expected_value_eur',
      'name',
      'province_code',
      'purchase_probability',
      'recommended_plan',
      'sector',
    ]);
  });
});

describe('listCompanies: orden', () => {
  const companies = [
    company('a.es', { expected_value_eur: 100, purchase_probability: 0.9, employees: 50 }),
    company('b.es', { expected_value_eur: 300, purchase_probability: 0.1, employees: 200 }),
    company('c.es', { expected_value_eur: 200, purchase_probability: 0.5, employees: 300 }),
  ];
  const domains = (sort) => list(companies, { sort }).items.map((c) => c.domain);

  it.each([
    ['expected_value', ['b.es', 'c.es', 'a.es']],
    ['purchase_probability', ['a.es', 'c.es', 'b.es']],
    ['employees', ['c.es', 'b.es', 'a.es']],
  ])('sort=%s → de mayor a menor', (sort, expected) => {
    expect(domains(sort)).toEqual(expected);
  });

  it('si empatan, desempata por dominio (orden estable al paginar)', () => {
    const tied = [company('z.es'), company('m.es'), company('a.es')];
    expect(list(tied).items.map((c) => c.domain)).toEqual(['a.es', 'm.es', 'z.es']);
  });

  it('no modifica la lista original', () => {
    const before = companies.map((c) => c.domain);
    list(companies);
    expect(companies.map((c) => c.domain)).toEqual(before);
  });
});

describe('listCompanies: paginación', () => {
  // 45 empresas con valores 45, 44, ... 1
  const companies = Array.from({ length: 45 }, (_, i) =>
    company(`e${String(i).padStart(2, '0')}.es`, { expected_value_eur: 45 - i }),
  );

  it('total cuenta todas las que cumplen los filtros, no solo la página', () => {
    const result = list(companies, { limit: 20 });
    expect(result.total).toBe(45);
    expect(result.items).toHaveLength(20);
  });

  it('offset salta las anteriores y las páginas no se solapan', () => {
    const page1 = list(companies, { limit: 20, offset: 0 }).items.map((c) => c.domain);
    const page2 = list(companies, { limit: 20, offset: 20 }).items.map((c) => c.domain);
    expect(page2[0]).toBe('e20.es');
    expect(page1.filter((d) => page2.includes(d))).toEqual([]);
  });

  it('la última página trae las que quedan', () => {
    expect(list(companies, { limit: 20, offset: 40 }).items).toHaveLength(5);
  });

  it('offset más allá del final → items vacío pero total igual', () => {
    expect(list(companies, { offset: 1000 })).toEqual({ total: 45, items: [] });
  });
});
