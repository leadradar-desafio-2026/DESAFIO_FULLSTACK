import { useEffect, useState } from 'react';
import { leadsToCsv, downloadCsv } from '../utils/exportCsv';
import { getMyLeads, updateLead, deleteLead } from '../services/api';
import '../styles/leads.css';

const STATUSES = [
  { value: 'pendiente', label: 'Pendiente' },
  { value: 'llamado', label: 'Llamado' },
  { value: 'interesado', label: 'Interesado' },
  { value: 'descartado', label: 'Descartado' },
];

function euros(amount) {
  return (amount || 0).toLocaleString('es-ES') + ' €';
}

export default function LeadsPage() {
  const [leads, setLeads] = useState([]);
  const [notes, setNotes] = useState({});
  const [filter, setFilter] = useState('todos');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savingId, setSavingId] = useState(null);

  useEffect(() => {
    getMyLeads()
      .then((data) => {
        setLeads(data);
        const initialNotes = {};
        for (const lead of data) {
          initialNotes[lead.id] = lead.note || '';
        }
        setNotes(initialNotes);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function handleStatusChange(id, status) {
    setError('');
    try {
      const updated = await updateLead(id, { status });
      setLeads((prev) => prev.map((item) => (item.id === id ? updated : item)));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSaveNote(id) {
    setError('');
    setSavingId(id);
    try {
      const updated = await updateLead(id, { note: notes[id] ?? '' });
      setLeads((prev) => prev.map((item) => (item.id === id ? updated : item)));
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingId(null);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('¿Quitar este lead?')) return;
    setError('');
    try {
      await deleteLead(id);
      setLeads((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  const totalValue = leads.reduce(
    (sum, lead) => sum + (lead.company?.expected_value_eur || 0),
    0,
  );

  const countByStatus = STATUSES.reduce((acc, s) => {
    acc[s.value] = leads.filter((l) => l.status === s.value).length;
    return acc;
  }, {});

  const visibleLeads =
    filter === 'todos' ? leads : leads.filter((lead) => lead.status === filter);

  function handleDownload() {
  const today = new Date().toISOString().slice(0, 10);
  downloadCsv(`mis-leads-${today}.csv`, leadsToCsv(visibleLeads));
 }

  return (
    <section className="leads-page">
      <div className="leads-head">
        <h2>Mis leads</h2>

        {leads.length > 0 && (
          <div className="leads-summary">
            {STATUSES.map((s) => (
              <span key={s.value} className="leads-stat">
                <strong>{countByStatus[s.value]}</strong> {s.label.toLowerCase()}
              </span>
            ))}
            <span className="leads-stat leads-stat--accent">
              <strong>{euros(totalValue)}</strong> valor esperado
            </span>
          </div>
        )}

        <button
          type="button"
          className="lead-btn leads-download"
          onClick={handleDownload}
          disabled={visibleLeads.length === 0}
        >
          Descargar CSV
        </button>
      </div>

      {error && <p role="alert" className="search-error">{error}</p>}

      {loading ? (
        <p>Cargando...</p>
      ) : leads.length === 0 ? (
        <p className="leads-empty">
          Todavía no has guardado empresas. Búscalas en Analizar.
        </p>
      ) : (
        <>
          <div className="leads-filters">
            <button
              type="button"
              className={filter === 'todos' ? 'leads-filter-btn active' : 'leads-filter-btn'}
              onClick={() => setFilter('todos')}
            >
              Todos ({leads.length})
            </button>
            {STATUSES.map((s) => (
              <button
                key={s.value}
                type="button"
                className={filter === s.value ? 'leads-filter-btn active' : 'leads-filter-btn'}
                onClick={() => setFilter(s.value)}
              >
                {s.label} ({countByStatus[s.value]})
              </button>
            ))}
          </div>

          <div className="leads-list">
            {visibleLeads.map((lead) => (
              <article key={lead.id} className="lead-card">
                <div className="lead-top">
                  <div>
                    <h3 className="lead-title">{lead.company?.name || lead.domain}</h3>
                    <span className="lead-domain">{lead.domain}</span>
                  </div>

                  <div className="lead-metrics">
                    <span>
                      {Math.round((lead.company?.purchase_probability || 0) * 100)} % prob.
                    </span>
                    <strong>{euros(lead.company?.expected_value_eur)}</strong>
                  </div>
                </div>

                <div className="lead-controls">
                  <select
                    aria-label={`Estado de ${lead.company?.name || lead.domain}`}
                    className="lead-select"
                    value={lead.status}
                    onChange={(e) => handleStatusChange(lead.id, e.target.value)}
                  >
                    {STATUSES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>

                  <input
                    type="text"
                    className="lead-note-input"
                    maxLength={500}
                    placeholder="Añadir nota (máx. 500 caracteres)..."
                    aria-label={`Nota para ${lead.company?.name || lead.domain}`}
                    value={notes[lead.id] ?? ''}
                    onChange={(e) =>
                      setNotes((prev) => ({ ...prev, [lead.id]: e.target.value }))
                    }
                  />

                  <button
                    type="button"
                    className="lead-btn"
                    disabled={savingId === lead.id}
                    onClick={() => handleSaveNote(lead.id)}
                  >
                    {savingId === lead.id ? 'Guardando...' : 'Guardar nota'}
                  </button>

                  <button
                    type="button"
                    className="lead-btn lead-btn--danger"
                    onClick={() => handleDelete(lead.id)}
                  >
                    Quitar
                  </button>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}