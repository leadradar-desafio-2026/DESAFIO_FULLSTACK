import { useEffect, useState } from 'react';
import { getTeamLeads, getSalespeople } from '../services/api';
import AddSalespersonForm from '../components/AddSalespersonForm';
import NoteDialog from '../components/NoteDialog';
import { leadsToCsv, downloadCsv } from '../utils/exportCsv';
import { SkeletonRows } from '../components/Skeleton';
import '../styles/team.css';

function euros(amount) {
  return (amount || 0).toLocaleString('es-ES', { useGrouping: 'always' }) + ' €';
}

const STATUS_LABEL = {
  pendiente: 'Pendiente',
  llamado: 'Llamado',
  interesado: 'Interesado',
  descartado: 'Descartado',
};

const STATUSES = Object.keys(STATUS_LABEL);

// Contadores vacíos: uno por estado, más el total y el valor
function emptyCounts() {
  return { total: 0, pendiente: 0, llamado: 0, interesado: 0, descartado: 0, expectedValue: 0 };
}

export default function TeamPage() {
  const [leads, setLeads] = useState([]);
  const [salespeople, setSalespeople] = useState([]);
  const [repFilter, setRepFilter] = useState('todos');
  const [statusFilter, setStatusFilter] = useState('todos');
  // false = leads del equipo (con filtros); true = estadísticas de cada comercial
  const [showStats, setShowStats] = useState(false);
  // Lead cuya nota se está leyendo en la ventanita (null = cerrada)
  const [noteLead, setNoteLead] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([getTeamLeads(), getSalespeople()])
      .then(([teamLeads, people]) => {
        setLeads(teamLeads);
        setSalespeople(people);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  // Resumen por comercial, agrupado por id (dos comerciales pueden llamarse igual).
  // Salen todos los comerciales, también los que aún no tienen leads.
  const byRep = new Map();
  for (const person of salespeople) {
    byRep.set(person.id, { id: person.id, name: person.name, ...emptyCounts() });
  }
  const team = emptyCounts();
  for (const lead of leads) {
    const id = lead.user?.id;
    if (!byRep.has(id)) {
      byRep.set(id, { id, name: lead.user?.name || 'Sin asignar', ...emptyCounts() });
    }
    const value = lead.company?.expected_value_eur || 0;
    for (const counts of [byRep.get(id), team]) {
      counts.total += 1;
      if (lead.status in counts) counts[lead.status] += 1;
      counts.expectedValue += value;
    }
  }

  const reps = [...byRep.values()];
  // En las estadísticas, primero quien más valor lleva
  const repsByValue = [...reps].sort((a, b) => b.expectedValue - a.expectedValue || b.total - a.total);

  const filteredLeads = leads.filter((lead) => {
    const repOk = repFilter === 'todos' || String(lead.user?.id) === repFilter;
    const statusOk = statusFilter === 'todos' || lead.status === statusFilter;
    return repOk && statusOk;
  });

  // Descarga los leads que se ven ahora (con los filtros de comercial y estado aplicados)
  function handleDownload() {
    const today = new Date().toISOString().slice(0, 10);
    downloadCsv(`leads-equipo-${today}.csv`, leadsToCsv(filteredLeads, { withSalesperson: true }));
  }

  function handleAdded(user) {
    setSalespeople((prev) => [...prev, { ...user, leads: 0 }].sort((a, b) => a.name.localeCompare(b.name)));
  }

  return (
    <section className="team-page">
      <div className="team-head">
        <h1 className="page-title">Equipo</h1>
        {!loading && !error && (
          <button type="button" className="btn team-toggle" onClick={() => setShowStats((v) => !v)}>
            {showStats ? 'Leads del equipo' : 'Estadísticas del equipo'}
          </button>
        )}
        {!loading && (
          <p className="team-summary">
            {reps.length} comerciales · {team.total} leads ·{' '}
            <strong className="accent">{euros(team.expectedValue)}</strong>
          </p>
        )}
      </div>

      {error && <p role="alert" className="search-error">{error}</p>}

      {loading ? (
        <SkeletonRows rows={6} label="Cargando el equipo…" />
      ) : (
        <div className="team-layout">
          <div className="team-main">
            {showStats ? (
              <>
                <h2 className="eyebrow">Estadísticas de cada comercial</h2>
                <dl className="team-totals">
                  <div>
                    <dt>Leads</dt>
                    <dd>{team.total}</dd>
                  </div>
                  {STATUSES.map((status) => (
                    <div key={status} className={`team-totals--${status}`}>
                      <dt>{STATUS_LABEL[status]}s</dt>
                      <dd>{team[status]}</dd>
                    </div>
                  ))}
                  <div>
                    <dt>Valor esperado</dt>
                    <dd className="accent">{euros(team.expectedValue)}</dd>
                  </div>
                </dl>

                <div className="team-table-wrap">
                  <table className="team-table team-table--stats">
                    <thead>
                      <tr>
                        <th>Comercial</th>
                        <th>Reparto</th>
                        <th>Leads</th>
                        <th title="Pendientes">Pend.</th>
                        <th title="Llamados">Llam.</th>
                        <th title="Interesados">Inter.</th>
                        <th title="Descartados">Desc.</th>
                        <th>Valor esperado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {repsByValue.map((rep) => (
                        <tr key={rep.id}>
                          <td data-label="Comercial">
                            <strong>{rep.name}</strong>
                          </td>
                          <td data-label="Reparto">
                            <span
                              className="team-bar"
                              role="img"
                              aria-label={STATUSES.map((s) => `${rep[s]} ${STATUS_LABEL[s].toLowerCase()}`).join(', ')}
                            >
                              {rep.total > 0 &&
                                STATUSES.map((s) =>
                                  rep[s] > 0 ? (
                                    <span
                                      key={s}
                                      className={`team-bar--${s}`}
                                      style={{ width: `${(rep[s] / rep.total) * 100}%` }}
                                    />
                                  ) : null,
                                )}
                            </span>
                          </td>
                          <td data-label="Leads">{rep.total}</td>
                          {STATUSES.map((s) => (
                            <td key={s} data-label={`${STATUS_LABEL[s]}s`}>
                              {rep[s]}
                            </td>
                          ))}
                          <td data-label="Valor esperado" className="accent">
                            {euros(rep.expectedValue)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <>
                <div className="team-filters">
                  <select
                    aria-label="Filtrar por comercial"
                    className="team-select"
                    value={repFilter}
                    onChange={(e) => setRepFilter(e.target.value)}
                  >
                    <option value="todos">Todos los comerciales</option>
                    {reps.map((rep) => (
                      <option key={rep.id} value={String(rep.id)}>
                        {rep.name}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Filtrar por estado"
                    className="team-select"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <option value="todos">Todos los estados</option>
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {STATUS_LABEL[s]}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    className="btn team-download"
                    onClick={handleDownload}
                    disabled={filteredLeads.length === 0}
                  >
                    Descargar CSV
                  </button>
                </div>

                <div className="team-table-wrap">
                  <table className="team-table">
                    <thead>
                      <tr>
                        <th>Empresa</th>
                        <th>Comercial</th>
                        <th>Estado</th>
                        <th>Prob.</th>
                        <th>Valor / año</th>
                        <th>Nota</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredLeads.map((lead) => (
                        <tr key={lead.id}>
                          <td data-label="Empresa">
                            <strong>{lead.company?.name || lead.domain}</strong>
                            <small>{lead.domain}</small>
                          </td>
                          <td data-label="Comercial">{lead.user?.name || '—'}</td>
                          <td data-label="Estado">
                            <span className={`team-status team-status--${lead.status}`}>
                              {STATUS_LABEL[lead.status] || lead.status}
                            </span>
                          </td>
                          <td data-label="Prob.">
                            {Math.round((lead.company?.purchase_probability || 0) * 100)} %
                          </td>
                          <td data-label="Valor / año" className="accent">
                            {euros(lead.company?.expected_value_eur)}
                          </td>
                          <td data-label="Nota" className="team-note">
                            {lead.note ? (
                              <button
                                type="button"
                                className="team-note-btn"
                                title="Ver la nota entera"
                                onClick={() => setNoteLead(lead)}
                              >
                                {lead.note}
                              </button>
                            ) : (
                              '—'
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="muted team-count">
                  Mostrando {filteredLeads.length} de {leads.length} leads
                </p>
              </>
            )}
          </div>

          <aside className="team-side">
            <AddSalespersonForm onAdded={handleAdded} />
          </aside>
        </div>
      )}

      {noteLead && (
        <NoteDialog
          title={noteLead.company?.name || noteLead.domain}
          subtitle={`${noteLead.user?.name || 'Sin comercial'} · ${STATUS_LABEL[noteLead.status] || noteLead.status}`}
          note={noteLead.note}
          onClose={() => setNoteLead(null)}
        />
      )}
    </section>
  );
}
