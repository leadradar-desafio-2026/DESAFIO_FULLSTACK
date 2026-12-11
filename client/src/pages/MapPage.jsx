import { useEffect, useState } from 'react';
import HeatMap from '../components/HeatMap';
import MapLegend from '../components/MapLegend';
import { getProvinces, getProvinceCompanies } from '../services/api';

export default function MapPage() {
  const [totals, setTotals] = useState({});
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [top, setTop] = useState([]);
  const [loadingTop, setLoadingTop] = useState(false);

  // Al abrir la página, pide al back los totales por provincia
  useEffect(() => {
    getProvinces()
      .then(setTotals)
      .catch((err) => setError(err.message));
  }, []);

  // Al tocar una provincia, pide sus 5 mejores empresas
  async function handleSelect(province) {
    setSelected(province);
    setTop([]);
    setError('');
    setLoadingTop(true);

    try {
      setTop(await getProvinceCompanies(province.code));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingTop(false);
    }
  }

  return (
    <section>
      <h2>Mapa de calor</h2>
      {error && <p role="alert">{error}</p>}
      <HeatMap totals={totals} onSelect={handleSelect} />
      <MapLegend />

      {selected && (
        <div>
          <h3>Mejores empresas en {selected.name}</h3>
          {loadingTop && <p>Cargando...</p>}
          {!loadingTop && !error && top.length === 0 && (
            <p>No hay empresas objetivo en esta provincia.</p>
          )}
          {top.length > 0 && (
            <ol>
              {top.map((company) => (
                <li key={company.domain}>
                  {company.name}: {Math.round(company.purchase_probability * 100)} % ·{' '}
                  {company.expected_value_eur.toLocaleString('es-ES')} €
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </section>
  );
}