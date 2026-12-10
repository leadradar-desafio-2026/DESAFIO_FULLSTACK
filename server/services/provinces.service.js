// Agrupa las empresas objetivo por provincia para el mapa de calor
export function groupByProvince(companies) {
  const totals = {};

  for (const company of companies) {
    if (!company.is_target) {
      continue;
    }
    const code = company.province_code;
    if (!totals[code]) {
      totals[code] = { companies: 0, expectedValue: 0 };
    }
    totals[code].companies += 1;
    totals[code].expectedValue += company.expected_value_eur;
  }

  return totals;
}
