import { useEffect, useState } from 'react';
import Header from './components/Header';
import SearchBar from './components/SearchBar';
import CompanyCard from './components/CompanyCard';
import MapPage from './pages/MapPage';
import LoginPage from './pages/LoginPage';
import LeadsPage from './pages/LeadsPage';
import TeamPage from './pages/TeamPage';
import { getCompany, getMe, logout, setOnUnauthorized } from './services/api';

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('analizar');

  useEffect(() => {
    setOnUnauthorized(() => setUser(null));

    // Preguntamos al servidor si hay sesión (la cookie viaja sola)
    getMe()
      .then((data) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setCheckingSession(false));
  }, []);

  async function handleLogout() {
    try {
      await logout();
    } catch {
      // Aunque falle la red, en esta pantalla se cierra igual
    }
    setUser(null);
    setCompany(null);
    setError('');
    setTab('analizar');
  }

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

  if (checkingSession) return <p>Cargando...</p>;
  if (!user) return <LoginPage onLogin={setUser} />;

  return (
    <>
      <Header tab={tab} onTabChange={setTab} user={user} onLogout={handleLogout} />
      <main>
        {tab === 'analizar' && (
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
        )}
        {tab === 'mapa' && <MapPage />}
        {tab === 'leads' && <LeadsPage />}
        {tab === 'equipo' && user.role === 'jefe' && <TeamPage />}
      </main>
    </>
  );
}