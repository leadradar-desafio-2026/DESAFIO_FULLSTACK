import { useEffect, useState } from 'react';
import { getTeamLeads } from '../services/api';
import '../styles/team.css';

function euros(amount) {
  return (amount || 0).toLocaleString('es-ES') + ' €';
}

export default function TeamPage() {
  const [leads, setLeads] = useState([]);
  const [repFilter, setRepFilter] = useState('todos');
  const [statusFilter, setStatusFilter] = useState('todos');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getTeamLeads()
      .then(setLeads)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  // Agrupar resumen por comercial
  const byRep = {};
  for (const lead of leads) {
    const repName = lead.user?.name || 'Sin asignar';
    if (!byRep[repName]) {
      byRep[repName] = { name: repName, total: 0, interesados: 0, expectedValue: 0 };
    }
    byRep[repName].total += 1;
    if (lead.status === 'interesado') byRep[repName].interesados += 1;
    byRep[repName].expectedValue += lead.company?.expected_value_eur || 0;
  }

  const reps = Object.values(byRep);

  const filteredLeads = leads.filter((lead) => {
    const repOk = repFilter === 'todos' || lead.user?.name === repFilter;
    const statusOk = statusFilter === 'todos' || lead.status === statusFilter;
    return repOk && statusOk;
  });

  return (
    <section className="team-page">
      <h2>Equipo</h2>

      {error && <p role="alert" className="search-error">{error}</p>}

      {loading ? (
        <p>Cargando...</p>
      ) : (
        <>
          <div className="team-cards">
            {reps.map((rep) => (
              <article key={rep.name} className="team-rep-card">
                <h3>{rep.name}</h3>
                <div className="team-rep-kpis">
                  <div>
                    <strong>{rep.total}</strong>
                    <span>leads</span>
                  </div>
                  <div>
                    <strong>{rep.interesados}</strong>
                    <span>interesados</span>
                  </div>
                  <div>
                    <strong className="accent">{euros(rep.expectedValue)}</strong>
                    <span>valor esperado</span>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <div className="team-filters">
            <select
              aria-label="Filtrar por comercial"
              className="team-select"
              value={repFilter}
              onChange={(e) => setRepFilter(e.target.value)}
            >
              <option value="todos">Todos los comerciales</option>
              {reps.map((rep) => (
                <option key={rep.name} value={rep.name}>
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
              <option value="pendiente">Pendiente</option>
              <option value="llamado">Llamado</option>
              <option value="interesado">Interesado</option>
              <option value="descartado">Descartado</option>
            </select>
          </div>

          <div className="team-table-wrap">
            <table className="team-table">
              <thead>
                <tr>
                  <th>Comercial</th>
                  <th>Empresa</th>
                  <th>Estado</th>
                  <th>Prob.</th>
                  <th>Valor esperado</th>
                  <th>Nota</th>
                </tr>
              </thead>
              <tbody>
                {filteredLeads.map((lead) => (
                  <tr key={lead.id}>
                    <td>{lead.user?.name || '—'}</td>
                    <td>
                      <strong>{lead.company?.name || lead.domain}</strong>
                      <br />
                      <small>{lead.domain}</small>
                    </td>
                    <td>
                      <span className="team-status">{lead.status}</span>
                    </td>
                    <td>{Math.round((lead.company?.purchase_probability || 0) * 100)} %</td>
                    <td>{euros(lead.company?.expected_value_eur)}</td>
                    <td>{lead.note || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}