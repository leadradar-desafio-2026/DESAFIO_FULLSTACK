import { useEffect, useState } from 'react';
import HeatMap from '../components/HeatMap';
import MapLegend from '../components/MapLegend';
import ProvincePanel from '../components/ProvincePanel';
import CompanyList from '../components/CompanyList';
import { Spinner } from '../components/Skeleton';
import { getProvinces, getCompanyList } from '../services/api';
import '../styles/map.css';

export default function MapPage() {
  const [totals, setTotals] = useState({});
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [top, setTop] = useState([]);
  const [loadingTop, setLoadingTop] = useState(false);
  const [loadingTotals, setLoadingTotals] = useState(true);
  const [showAll, setShowAll] = useState(false);
  // Empresa del top 5 que se ha pulsado: se abre su ficha debajo, en la lista
  const [openCompany, setOpenCompany] = useState(null);

  // Al abrir la página, pide al back los totales por provincia
  useEffect(() => {
    getProvinces()
      .then(setTotals)
      .catch((err) => setError(err.message))
      .finally(() => setLoadingTotals(false));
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
      setTop(await loadTop(province.code));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingTop(false);
    }
  }

  // Las 5 con más valor esperado, sacadas del listado (con sesión) para saber quién lleva cada una
  async function loadTop(code) {
    const list = await getCompanyList({ province: code, sort: 'expected_value', limit: 20 });
    return list.items.slice(0, 5);
  }

  // Al guardar una empresa o volver de una ficha, refrescamos el top 5 (quién lleva cada una)
  async function refreshTop() {
    if (!selected) return;
    try {
      setTop(await loadTop(selected.code));
    } catch {
      // si falla, se queda el top que había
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
      <h1 className="page-title">Mapa de calor</h1>
      <p className="muted page-lead">
        Dónde está el valor esperado de las pymes objetivo. Elige una provincia para ver sus
        mejores empresas.
      </p>

      <div className="map-layout">
        <div className="map-card">
          {/* Sin totales el mapa sale todo del mismo color: avisamos de que aún no han llegado */}
          {loadingTotals && (
            <div className="map-loading">
              <Spinner label="Cargando mapa…" showLabel />
            </div>
          )}
          <HeatMap totals={totals} selectedCode={selected?.code} onSelect={handleSelect} />
          <MapLegend />
        </div>

        <ProvincePanel
          province={selected}
          totals={totals}
          top={top}
          loading={loadingTop}
          loadingTotals={loadingTotals}
          error={error}
          onClear={clearSelection}
          onSelect={handleSelect}
          onShowAll={() => {
            // Objeto nuevo en cada clic: si hay una ficha abierta, la lista la cierra
            setOpenCompany({ domain: null });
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
          onChange={refreshTop}
          onClose={() => setShowAll(false)}
        />
      )}
    </section>
  );
}