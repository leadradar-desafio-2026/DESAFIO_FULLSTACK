import { useState } from 'react';
import companies from '../mocks/companies.json';
import HeatMap from '../components/HeatMap';
import { groupByProvince } from '../utils/groupByProvince';

const totals = groupByProvince(companies);

export default function MapPage() {
  const [selected, setSelected] = useState(null);

  const inProvince = companies.filter(
    (company) => company.province_code === selected?.code && company.is_target,
  );

  return (
    <section>
      <h2>Mapa de calor</h2>
      <HeatMap totals={totals} onSelect={setSelected} />

      {selected && (
        <div>
          <h3>Empresas objetivo en {selected.name}</h3>
          {inProvince.length === 0 ? (
            <p>No hay empresas objetivo en esta provincia.</p>
          ) : (
            <ul>
              {inProvince.map((company) => (
                <li key={company.domain}>
                  {company.name}: {Math.round(company.purchase_probability * 100)} %
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}