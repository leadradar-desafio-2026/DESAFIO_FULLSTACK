import Skeleton, { SkeletonArea, SkeletonRows } from './Skeleton';
import OwnerTag from './OwnerTag';
import { PROVINCES } from './HeatMap';

function euros(amount) {
  return amount.toLocaleString('es-ES', { useGrouping: 'always' }) + ' €';
}

// Panel de la derecha del mapa: cifras de la provincia y sus 5 mejores empresas
export default function ProvincePanel({
  province,
  totals,
  top,
  loading,
  loadingTotals,
  error,
  onClear,
  onSelect,
  onShowAll,
  onOpenCompany,
}) {
  // Sin provincia elegida: suma de toda España
  const all = Object.values(totals);
  const summary = province
    ? totals[province.code] || { companies: 0, qualified: 0, expectedValue: 0 }
    : {
        companies: all.reduce((sum, t) => sum + t.companies, 0),
        qualified: all.reduce((sum, t) => sum + (t.qualified || 0), 0),
        expectedValue: all.reduce((sum, t) => sum + t.expectedValue, 0),
      };

  // Solo las provincias con empresas objetivo, por orden alfabético
  const options = PROVINCES.filter((p) => totals[p.code]?.companies > 0).sort((a, b) =>
    a.name.localeCompare(b.name, 'es'),
  );

  function handlePick(event) {
    const picked = options.find((p) => p.code === event.target.value);
    if (picked) onSelect(picked);
  }

  return (
    <aside className="province-panel">
      <div className="province-panel-head">
        <h2>{province ? province.name : 'Toda España'}</h2>
        {province && (
          <button type="button" className="link-button" onClick={onClear}>
            Quitar ×
          </button>
        )}
        {/* Desplegable nativo: en el móvil abre la lista del sistema, mucho más fácil que tocar una provincia pequeña */}
        {options.length > 0 && (
          <select
            className="province-select"
            value=""
            onChange={handlePick}
            aria-label="Elegir provincia"
          >
            <option value="" disabled>
              {province ? 'Cambiar provincia' : 'Seleccionar provincia'}
            </option>
            {options.map((p) => (
              <option key={p.code} value={p.code} disabled={p.code === province?.code}>
                {p.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Mientras llegan los totales no enseñamos ceros: serían datos falsos */}
      {loadingTotals ? (
        <SkeletonArea label="Cargando cifras…">
          <div className="kpis">
            {['empresas objetivo', 'leads cualificados', 'valor esperado'].map((text) => (
              <div key={text}>
                <Skeleton width="80px" height="31px" />
                <span>{text}</span>
              </div>
            ))}
          </div>
        </SkeletonArea>
      ) : (
        <div className="kpis">
          <div>
            <strong>{summary.companies.toLocaleString('es-ES', { useGrouping: 'always' })}</strong>
            <span>empresas objetivo</span>
          </div>
          <div title="Empresas objetivo con probabilidad de compra del 50 % o más">
            <strong>{(summary.qualified || 0).toLocaleString('es-ES', { useGrouping: 'always' })}</strong>
            <span>leads cualificados</span>
          </div>
          <div>
            <strong className="accent">{euros(summary.expectedValue)}</strong>
            <span>valor esperado</span>
          </div>
        </div>
      )}

      {!province && (
        <p className="muted">Toca una provincia en el mapa o elígela en la lista para ver sus mejores empresas.</p>
      )}
      {province && loading && <SkeletonRows rows={5} height="52px" label="Cargando sus mejores empresas…" />}
      {province && error && <p role="alert">{error}</p>}
      {province && !loading && !error && top.length === 0 && (
        <p className="muted">No hay empresas objetivo en esta provincia.</p>
      )}

      {top.length > 0 && (
        <ol className="top-list">
          {top.map((company, index) => (
            <li key={company.domain}>
              <button type="button" className="top-item" onClick={() => onOpenCompany(company.domain)}>
                <span className="rank">{index + 1}</span>
                <span className="top-name">
                  <strong>{company.name}</strong>
                  <small>{company.domain}</small>
                  <OwnerTag owner={company.owner} />
                </span>
                <span className="top-value">
                  <strong>{Math.round(company.purchase_probability * 100)} %</strong>
                  <small>{euros(company.expected_value_eur)}</small>
                </span>
              </button>
            </li>
          ))}
        </ol>
      )}

      {province && summary.companies > 0 && (
        <button type="button" className="show-all" onClick={onShowAll}>
          Ver todas ({summary.companies.toLocaleString('es-ES', { useGrouping: 'always' })})
        </button>
      )}
    </aside>
  );
}