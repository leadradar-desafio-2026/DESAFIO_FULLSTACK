// Tests de los cálculos del mapa (services/provinces.service.js)
import { describe, it, expect } from 'vitest';
import { groupByProvince, getTopCompanies } from '../services/provinces.service.js';

// Empresas de prueba: solo los campos que usan las funciones
function company(domain, province, value, isTarget = true, probability = 0.5) {
  return {
    domain,
    name: domain,
    province_code: province,
    is_target: isTarget,
    purchase_probability: probability,
    recommended_plan: 'plan_1_business',
    expected_value_eur: value,
  };
}

describe('groupByProvince', () => {
  it('suma empresas y valor esperado por provincia', () => {
    const totals = groupByProvince([
      company('a.es', '46', 1000),
      company('b.es', '46', 500),
      company('c.es', '28', 300),
    ]);
    expect(totals).toEqual({
      46: { companies: 2, qualified: 2, expectedValue: 1500 },
      28: { companies: 1, qualified: 1, expectedValue: 300 },
    });
  });

  it('cualificadas: solo las de probabilidad 0,5 o más', () => {
    const totals = groupByProvince([
      company('justo.es', '46', 100, true, 0.5),
      company('alta.es', '46', 100, true, 0.9),
      company('baja.es', '46', 100, true, 0.49),
      company('no-objetivo.es', '46', 100, false, 0.9),
    ]);
    expect(totals['46']).toMatchObject({ companies: 3, qualified: 2 });
  });

  it('no cuenta las empresas que no son objetivo', () => {
    const totals = groupByProvince([company('a.es', '29', 1000, false)]);
    expect(totals).toEqual({});
  });

  it('sin empresas devuelve un objeto vacío', () => {
    expect(groupByProvince([])).toEqual({});
  });
});

describe('getTopCompanies', () => {
  const companies = [
    company('cien.es', '46', 100),
    company('quinientos.es', '46', 500),
    company('trescientos.es', '46', 300),
    company('doscientos.es', '46', 200),
    company('seiscientos.es', '46', 600),
    company('cuatrocientos.es', '46', 400),
    company('otra-provincia.es', '28', 9999),
    company('no-objetivo.es', '46', 9999, false),
  ];

  it('devuelve como máximo 5, ordenadas de mayor a menor valor', () => {
    const top = getTopCompanies(companies, '46');
    expect(top.map((c) => c.expected_value_eur)).toEqual([600, 500, 400, 300, 200]);
  });

  it('no mezcla otras provincias ni empresas no objetivo', () => {
    const domains = getTopCompanies(companies, '46').map((c) => c.domain);
    expect(domains).not.toContain('otra-provincia.es');
    expect(domains).not.toContain('no-objetivo.es');
  });

  it('solo devuelve los campos que necesita el mapa', () => {
    const [first] = getTopCompanies(companies, '46');
    expect(Object.keys(first).sort()).toEqual([
      'domain',
      'expected_value_eur',
      'name',
      'purchase_probability',
      'recommended_plan',
    ]);
  });

  it('provincia sin empresas → lista vacía', () => {
    expect(getTopCompanies(companies, '29')).toEqual([]);
  });

  it('no modifica la lista original', () => {
    const before = companies.map((c) => c.domain);
    getTopCompanies(companies, '46');
    expect(companies.map((c) => c.domain)).toEqual(before);
  });
});
