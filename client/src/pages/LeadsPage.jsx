import { useEffect, useState } from 'react';
import { leadsToCsv, downloadCsv } from '../utils/exportCsv';
import { getMyLeads, updateLead, deleteLead } from '../services/api';
import NoteDialog from '../components/NoteDialog';
import { SkeletonRows } from '../components/Skeleton';
import '../styles/leads.css';

const STATUSES = [
  { value: 'pendiente', label: 'Pendiente' },
  { value: 'llamado', label: 'Llamado' },
  { value: 'interesado', label: 'Interesado' },
  { value: 'descartado', label: 'Descartado' },
];

function euros(amount) {
  return (amount || 0).toLocaleString('es-ES', { useGrouping: 'always' }) + ' €';
}

export default function LeadsPage() {
  const [leads, setLeads] = useState([]);
  const [notes, setNotes] = useState({});
  const [filter, setFilter] = useState('todos');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savingId, setSavingId] = useState(null);
  // Lead cuya nota está abierta en la ventanita (null = cerrada)
  const [noteLead, setNoteLead] = useState(null);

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

  // Guardar desde la ventanita: si falla, el error lo enseña la propia ventanita
  async function handleSaveNoteFromDialog(id, text) {
    const updated = await updateLead(id, { note: text });
    setLeads((prev) => prev.map((item) => (item.id === id ? updated : item)));
    setNotes((prev) => ({ ...prev, [id]: updated.note ?? text }));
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
        <div>
          <h1 className="page-title">Mis leads</h1>
          {leads.length > 0 && (
            <p className="leads-summary">
              {STATUSES.map((s) => (
                <span key={s.value} className={`leads-stat leads-stat--${s.value}`}>
                  <strong>{countByStatus[s.value]}</strong> {s.label.toLowerCase()}
                </span>
              ))}
              <span className="leads-stat">
                <strong className="accent">{euros(totalValue)}</strong> valor esperado
              </span>
            </p>
          )}
        </div>

        <button
          type="button"
          className="btn leads-download"
          onClick={handleDownload}
          disabled={visibleLeads.length === 0}
        >
          Descargar CSV
        </button>
      </div>

      {error && <p role="alert" className="search-error">{error}</p>}

      {loading ? (
        <SkeletonRows rows={6} height="56px" label="Cargando tus leads…" />
      ) : leads.length === 0 ? (
        <p className="leads-empty">
          Todavía no has guardado empresas. Búscalas en Analizar.
        </p>
      ) : (
        <>
          <div className="leads-filters" role="group" aria-label="Filtrar por estado">
            <button
              type="button"
              className={filter === 'todos' ? 'leads-filter-btn active' : 'leads-filter-btn'}
              aria-pressed={filter === 'todos'}
              onClick={() => setFilter('todos')}
            >
              Todos ({leads.length})
            </button>
            {STATUSES.map((s) => (
              <button
                key={s.value}
                type="button"
                className={filter === s.value ? 'leads-filter-btn active' : 'leads-filter-btn'}
                aria-pressed={filter === s.value}
                onClick={() => setFilter(s.value)}
              >
                {s.label} ({countByStatus[s.value]})
              </button>
            ))}
          </div>

          <div className="leads-list">
            <div className="lead-row lead-row--head" aria-hidden="true">
              <span>Empresa</span>
              <span>Prob.</span>
              <span>Valor / año</span>
              <span>Estado</span>
              <span>Nota</span>
              <span />
            </div>
            {visibleLeads.map((lead) => (
              <article key={lead.id} className={`lead-row lead-row--${lead.status}`}>
                <div className="lead-company">
                  <h2 className="lead-title">{lead.company?.name || lead.domain}</h2>
                  <span className="lead-domain">{lead.domain}</span>
                </div>

                <span className="lead-prob">
                  {Math.round((lead.company?.purchase_probability || 0) * 100)} %
                </span>
                <strong className="lead-value">{euros(lead.company?.expected_value_eur)}</strong>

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

                <div className="lead-note">
                  <input
                    type="text"
                    className="lead-note-input"
                    maxLength={500}
                    placeholder="Añadir nota..."
                    aria-label={`Nota para ${lead.company?.name || lead.domain}`}
                    value={notes[lead.id] ?? ''}
                    onChange={(e) =>
                      setNotes((prev) => ({ ...prev, [lead.id]: e.target.value }))
                    }
                  />
                  <button
                    type="button"
                    className="lead-note-open"
                    aria-label={`Abrir la nota entera de ${lead.company?.name || lead.domain}`}
                    title="Ver y editar la nota entera"
                    onClick={() => setNoteLead(lead)}
                  >
                    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                      <path
                        d="M9.5 2.5h4v4M13.5 2.5 8.5 7.5M6.5 13.5h-4v-4M2.5 13.5l5-5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                      />
                    </svg>
                  </button>
                  <button
                    type="button"
                    className="link-button"
                    disabled={savingId === lead.id}
                    onClick={() => handleSaveNote(lead.id)}
                  >
                    {savingId === lead.id ? 'Guardando...' : 'Guardar'}
                  </button>
                </div>

                <button
                  type="button"
                  className="lead-remove"
                  aria-label={`Quitar ${lead.company?.name || lead.domain}`}
                  title="Quitar lead"
                  onClick={() => handleDelete(lead.id)}
                >
                  ×
                </button>
              </article>
            ))}
          </div>
        </>
      )}

      {noteLead && (
        <NoteDialog
          title={noteLead.company?.name || noteLead.domain}
          subtitle={noteLead.domain}
          note={notes[noteLead.id] ?? noteLead.note}
          editable
          onSave={(text) => handleSaveNoteFromDialog(noteLead.id, text)}
          onClose={() => setNoteLead(null)}
        />
      )}
    </section>
  );
}
