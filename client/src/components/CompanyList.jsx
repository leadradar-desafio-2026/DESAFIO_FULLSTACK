import { useEffect, useRef, useState } from 'react';
import CompanyCard from './CompanyCard';
import OwnerTag from './OwnerTag';
import { getCompany, getCompanyList } from '../services/api';
import { SkeletonRows } from './Skeleton';
import '../styles/company-list.css';

const SECTORS = {
  alimentacion: 'Alimentación',
  construccion: 'Construcción',
  despacho_profesional: 'Despacho profesional',
  educacion: 'Educación',
  hosteleria: 'Hostelería',
  industria: 'Industria',
  logistica: 'Logística',
  retail: 'Retail',
  sanidad: 'Sanidad',
};

const PLANS = {
  plan_1_business: 'Plan 1 Business',
  plan_2_enterprise: 'Plan 2 Enterprise',
  plan_3_enterprise_backup: 'Plan 3 Enterprise Backup',
  plan_4_compliance_awareness: 'Plan 4 Compliance & Awareness',
};

const SORTS = {
  expected_value: 'Valor esperado',
  purchase_probability: 'Probabilidad',
  employees: 'Empleados',
};

const PAGE_SIZES = [20, 50, 100];

function euros(amount) {
  return amount.toLocaleString('es-ES', { useGrouping: 'always' }) + ' €';
}

// Lista de todas las empresas objetivo de una provincia, con filtros y páginas
// open: { domain } para abrir directamente la ficha de una empresa (desde el top 5 del panel);
//       { domain: null } para cerrar la ficha que haya abierta y enseñar la lista ("Ver todas")
// onChange: aviso al mapa para que refresque su top 5 cuando alguien guarda una empresa
export default function CompanyList({ province, onClose, open, onChange }) {
  const [filters, setFilters] = useState({
    sector: '',
    plan: '',
    qualified: false,
    sort: 'expected_value',
  });
  const [pageSize, setPageSize] = useState(20);
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ total: 0, items: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [company, setCompany] = useState(null);
  // Sube en 1 al volver de una ficha: así la lista se pide de nuevo y sale quién lleva cada empresa
  const [reload, setReload] = useState(0);
  const sectionRef = useRef(null);

  // Al abrir la lista, bajamos hasta ella (en el móvil queda debajo del mapa)
  useEffect(() => {
    sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  // Cada vez que cambia un filtro o la página, pedimos la lista al back
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    getCompanyList({
      province: province.code,
      sector: filters.sector,
      plan: filters.plan,
      minProb: filters.qualified ? 0.5 : '',
      sort: filters.sort,
      limit: pageSize,
      offset: page * pageSize,
    })
      .then((result) => {
        if (active) setData(result);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    // Si el usuario cambia rápido de filtro, ignoramos la respuesta vieja
    return () => {
      active = false;
    };
  }, [province.code, filters, pageSize, page, reload]);

  // El panel pide abrir la ficha de una empresa, o volver a la lista ("Ver todas")
  useEffect(() => {
    if (!open) return;
    if (open.domain) {
      openCompany(open.domain);
    } else {
      // "company" es el de este render: si hay una ficha abierta, volvemos a la lista
      if (company) backToList();
      sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [open]);

  // Al cambiar un filtro volvemos a la primera página
  function changeFilter(name, value) {
    setFilters((current) => ({ ...current, [name]: value }));
    setPage(0);
  }

  function changePageSize(size) {
    setPageSize(size);
    setPage(0);
  }

  async function openCompany(domain) {
    setError('');
    try {
      setCompany(await getCompany(domain));
      sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) {
      setError(err.message);
    }
  }

  // Al salir de una ficha pedimos otra vez la lista y el top 5, por si se ha guardado la empresa
  function backToList() {
    setCompany(null);
    setReload((n) => n + 1);
    onChange?.();
  }

  // Ficha de una empresa: la misma de "Analizar", con "Guardar en mis leads"
  if (company) {
    return (
      <section className="company-list" ref={sectionRef}>
        <button type="button" className="link-button" onClick={backToList}>
          ← Volver a la lista
        </button>
        <CompanyCard company={company} onSaved={onChange} />
      </section>
    );
  }

  const from = data.total === 0 ? 0 : page * pageSize + 1;
  const to = Math.min((page + 1) * pageSize, data.total);

  return (
    <section className="company-list" ref={sectionRef}>
      <div className="company-list-head">
        <h3>Empresas objetivo en {province.name}</h3>
        <button type="button" className="link-button" onClick={onClose}>
          Cerrar ×
        </button>
      </div>

      <div className="company-filters">
        <label>
          Sector
          <select
            value={filters.sector}
            onChange={(e) => changeFilter('sector', e.target.value)}
          >
            <option value="">Todos</option>
            {Object.entries(SECTORS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>

        <label>
          Plan
          <select
            value={filters.plan}
            onChange={(e) => changeFilter('plan', e.target.value)}
          >
            <option value="">Todos</option>
            {Object.entries(PLANS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>

        <label>
          Ordenar por
          <select
            value={filters.sort}
            onChange={(e) => changeFilter('sort', e.target.value)}
          >
            {Object.entries(SORTS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>

        <label className="company-filters-check">
          <input
            type="checkbox"
            checked={filters.qualified}
            onChange={(e) => changeFilter('qualified', e.target.checked)}
          />
          Solo cualificadas (≥ 50%)
        </label>
      </div>

      {error && <p role="alert">{error}</p>}
      {loading && <SkeletonRows rows={8} label="Cargando empresas…" />}
      {!loading && !error && data.items.length === 0 && (
        <p className="muted">No hay empresas con estos filtros.</p>
      )}

      {!loading && data.items.length > 0 && (
        <table className="company-table">
          <thead>
            <tr>
              <th>Empresa</th>
              <th>Sector</th>
              <th>Empleados</th>
              <th>Probabilidad</th>
              <th>Plan</th>
              <th>Valor esperado</th>
              <th>Comercial</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((item) => (
              <tr key={item.domain}>
                <td>
                  <button
                    type="button"
                    className="link-button"
                    onClick={() => openCompany(item.domain)}
                  >
                    {item.name}
                  </button>
                  <small>{item.domain}</small>
                </td>
                <td data-label="Sector">{SECTORS[item.sector] || item.sector}</td>
                <td data-label="Empleados">{item.employees}</td>
                <td data-label="Probabilidad">
                  {Math.round(item.purchase_probability * 100)} %
                </td>
                <td data-label="Plan">{PLANS[item.recommended_plan] || '—'}</td>
                <td data-label="Valor esperado" className="accent">
                  {euros(item.expected_value_eur)}
                </td>
                <td data-label="Comercial">
                  <OwnerTag owner={item.owner} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <div className="pager">
        <span>
          {from.toLocaleString('es-ES', { useGrouping: 'always' })}-{to.toLocaleString('es-ES', { useGrouping: 'always' })} de{' '}
          {data.total.toLocaleString('es-ES', { useGrouping: 'always' })}
        </span>
        <label>
          Por página
          <select
            value={pageSize}
            onChange={(e) => changePageSize(Number(e.target.value))}
          >
            {PAGE_SIZES.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          disabled={loading || page === 0}
          onClick={() => setPage(page - 1)}
        >
          ← Anterior
        </button>
        <button
          type="button"
          disabled={loading || to >= data.total}
          onClick={() => setPage(page + 1)}
        >
          Siguiente →
        </button>
      </div>
    </section>
  );
}