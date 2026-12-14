import { useState } from 'react';
import Header from './components/Header';
import SearchBar from './components/SearchBar';
import CompanyCard from './components/CompanyCard';
import MapPage from './pages/MapPage';
import { getCompany } from './services/api';

export default function App() {
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('analizar');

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
    <>
      <Header tab={tab} onTabChange={setTab} />
      <main>
        {tab === 'analizar' ? (
          <>
            <SearchBar onSearch={handleSearch} loading={loading} />
            {loading && <p>Cargando…</p>}
            {error && (
              <p role="alert" className="search-error">
                {error}
              </p>
            )}
            {company && <CompanyCard company={company} />}
          </>
        ) : (
          <MapPage />
        )}
      </main>
    </>
  );
}
