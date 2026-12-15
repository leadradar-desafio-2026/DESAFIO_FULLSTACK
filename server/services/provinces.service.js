// Lead cualificado: empresa objetivo con probabilidad de compra de 0,5 o más (criterio de Data)
export const QUALIFIED_MIN = 0.5;

// Agrupa las empresas objetivo por provincia para el mapa de calor
export function groupByProvince(companies) {
  const totals = {};

  for (const company of companies) {
    if (!company.is_target) {
      continue;
    }
    const code = company.province_code;
    if (!totals[code]) {
      totals[code] = { companies: 0, qualified: 0, expectedValue: 0 };
    }
    totals[code].companies += 1;
    if (company.purchase_probability >= QUALIFIED_MIN) {
      totals[code].qualified += 1;
    }
    totals[code].expectedValue += company.expected_value_eur;
  }

  return totals;
}

// Las mejores empresas objetivo de una provincia, ordenadas por valor esperado
export function getTopCompanies(companies, code, limit = 5) {
  return companies
    .filter((company) => company.is_target && company.province_code === code)
    .sort((a, b) => b.expected_value_eur - a.expected_value_eur)
    .slice(0, limit)
    .map((company) => ({
      domain: company.domain,
      name: company.name,
      purchase_probability: company.purchase_probability,
      recommended_plan: company.recommended_plan,
      expected_value_eur: company.expected_value_eur,
    }));
}
