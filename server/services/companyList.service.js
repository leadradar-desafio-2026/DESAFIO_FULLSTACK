// Listado de empresas objetivo con filtros, orden y paginación (GET /api/companies)

// Valores que aceptamos en los filtros (los que vienen en los datos de Data)
export const SECTORS = [
  'alimentacion',
  'construccion',
  'despacho_profesional',
  'educacion',
  'hosteleria',
  'industria',
  'logistica',
  'retail',
  'sanidad',
];

export const PLANS = [
  'plan_1_business',
  'plan_2_enterprise',
  'plan_3_enterprise_backup',
  'plan_4_compliance_awareness',
];

// ?sort= → campo de la empresa por el que se ordena
export const SORT_FIELDS = {
  expected_value: 'expected_value_eur',
  purchase_probability: 'purchase_probability',
  employees: 'employees',
};

export const PAGE_SIZES = [20, 50, 100];

// Recibe filtros ya validados por el controller
export function listCompanies(companies, { province, sector, plan, minProb, sort, limit, offset }) {
  const field = SORT_FIELDS[sort];

  const matches = companies
    .filter(
      (company) =>
        company.is_target &&
        (!province || company.province_code === province) &&
        (!sector || company.sector === sector) &&
        (!plan || company.recommended_plan === plan) &&
        company.purchase_probability >= minProb,
    )
    // De mayor a menor; si empatan, por dominio para que cada página sea siempre igual
    .sort((a, b) => b[field] - a[field] || a.domain.localeCompare(b.domain));

  return {
    total: matches.length,
    items: matches.slice(offset, offset + limit).map((company) => ({
      domain: company.domain,
      name: company.name,
      province_code: company.province_code,
      sector: company.sector,
      employees: company.employees,
      purchase_probability: company.purchase_probability,
      recommended_plan: company.recommended_plan,
      expected_value_eur: company.expected_value_eur,
    })),
  };
}
