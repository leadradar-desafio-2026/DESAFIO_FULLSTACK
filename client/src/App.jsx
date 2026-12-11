import { useState } from 'react';
import SearchBar from './components/SearchBar';
import CompanyCard from './components/CompanyCard';
import MapPage from './pages/MapPage';
import { getCompany } from './services/api';

export default function App() {
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSearch(domain) {
    setLoading(true);
    setError('');
    setCompany(null);
    try {
      setCompany(await getCompany(domain));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main>
      <h1>LeadRadar</h1>
      <SearchBar onSearch={handleSearch} loading={loading} />
      {loading && <p>Cargando…</p>}
      {error && <p role="alert">{error}</p>}
      {company && <CompanyCard company={company} />}
      <MapPage />
    </main>
  );
}
