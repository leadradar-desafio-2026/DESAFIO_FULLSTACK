import { useEffect, useState } from 'react';
import HeatMap from '../components/HeatMap';
import MapLegend from '../components/MapLegend';
import ProvincePanel from '../components/ProvincePanel';
import CompanyList from '../components/CompanyList';
import { getProvinces, getProvinceCompanies } from '../services/api';
import '../styles/map.css';

export default function MapPage() {
  const [totals, setTotals] = useState({});
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [top, setTop] = useState([]);
  const [loadingTop, setLoadingTop] = useState(false);
  const [showAll, setShowAll] = useState(false);
  // Empresa del top 5 que se ha pulsado: se abre su ficha debajo, en la lista
  const [openCompany, setOpenCompany] = useState(null);

  // Al abrir la página, pide al back los totales por provincia
  useEffect(() => {
    getProvinces()
      .then(setTotals)
      .catch((err) => setError(err.message));
  }, []);

  // Al tocar una provincia, pide sus 5 mejores empresas. Si ya estaba elegida, la quita.
  async function handleSelect(province) {
    if (selected?.code === province.code) {
      clearSelection();
      return;
    }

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

  function clearSelection() {
    setSelected(null);
    setTop([]);
    setError('');
    setShowAll(false);
    setOpenCompany(null);
  }

  // Un objeto nuevo en cada clic, así se abre aunque pulses la misma empresa dos veces
  function handleOpenCompany(domain) {
    setOpenCompany({ domain });
    setShowAll(true);
  }

  return (
    <section className="map-page">
      <h2>Mapa de calor</h2>
      <p className="muted">
        Dónde está el valor esperado de las pymes objetivo. Toca una provincia para ver sus
        mejores empresas.
      </p>

      <div className="map-layout">
        <div className="map-card">
          <HeatMap totals={totals} selectedCode={selected?.code} onSelect={handleSelect} />
          <MapLegend />
        </div>

        <ProvincePanel
          province={selected}
          totals={totals}
          top={top}
          loading={loadingTop}
          error={error}
          onClear={clearSelection}
          onShowAll={() => {
            setOpenCompany(null);
            setShowAll(true);
          }}
          onOpenCompany={handleOpenCompany}
        />
      </div>

      {selected && showAll && (
        <CompanyList
          key={selected.code}
          province={selected}
          open={openCompany}
          onClose={() => setShowAll(false)}
        />
      )}
    </section>
  );
}