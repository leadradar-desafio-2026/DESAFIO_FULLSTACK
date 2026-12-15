import { useEffect, useState } from 'react';
import { getTeamLeads, getSalespeople } from '../services/api';
import AddSalespersonForm from '../components/AddSalespersonForm';
import '../styles/team.css';

function euros(amount) {
  return (amount || 0).toLocaleString('es-ES') + ' €';
}

const STATUS_LABEL = {
  pendiente: 'Pendiente',
  llamado: 'Llamado',
  interesado: 'Interesado',
  descartado: 'Descartado',
};

export default function TeamPage() {
  const [leads, setLeads] = useState([]);
  const [salespeople, setSalespeople] = useState([]);
  const [repFilter, setRepFilter] = useState('todos');
  const [statusFilter, setStatusFilter] = useState('todos');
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
    byRep.set(person.id, { id: person.id, name: person.name, total: 0, interesados: 0, expectedValue: 0 });
  }
  for (const lead of leads) {
    const id = lead.user?.id;
    if (!byRep.has(id)) {
      byRep.set(id, { id, name: lead.user?.name || 'Sin asignar', total: 0, interesados: 0, expectedValue: 0 });
    }
    const rep = byRep.get(id);
    rep.total += 1;
    if (lead.status === 'interesado') rep.interesados += 1;
    rep.expectedValue += lead.company?.expected_value_eur || 0;
  }

  const reps = [...byRep.values()];

  const filteredLeads = leads.filter((lead) => {
    const repOk = repFilter === 'todos' || String(lead.user?.id) === repFilter;
    const statusOk = statusFilter === 'todos' || lead.status === statusFilter;
    return repOk && statusOk;
  });

  function handleAdded(user) {
    setSalespeople((prev) => [...prev, { ...user, leads: 0 }].sort((a, b) => a.name.localeCompare(b.name)));
  }

  return (
    <section className="team-page">
      <h2>Equipo</h2>

      {error && <p role="alert" className="search-error">{error}</p>}

      {loading ? (
        <p>Cargando...</p>
      ) : (
        <>
          <AddSalespersonForm onAdded={handleAdded} />

          <div className="team-cards">
            {reps.map((rep) => (
              <article key={rep.id} className="team-rep-card">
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
                      <span className="team-status">{STATUS_LABEL[lead.status] || lead.status}</span>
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