import { useEffect, useState } from 'react';
import Header from './components/Header';
import SearchBar from './components/SearchBar';
import CompanyCard from './components/CompanyCard';
import AnalyzeHome, { AnalyzeIntro } from './components/AnalyzeHome';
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
  // Lo que se buscó por última vez: el buscador lo enseña también al pulsar un ejemplo
  const [searched, setSearched] = useState('');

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
    setSearched('');
    setTab('analizar');
  }

  async function handleSearch(domain) {
    setLoading(true);
    setError('');
    setCompany(null);
    setSearched(domain);
    try {
      setCompany(await getCompany(domain));
    } catch (err) {
      // El 404 del back es seco: aquí lo explicamos con palabras de comercial
      setError(
        err.message === 'Empresa no encontrada'
          ? 'No tenemos esa empresa en la base de Data. Revisa el dominio o prueba con una de las de abajo.'
          : err.message,
      );
    } finally {
      setLoading(false);
    }
  }

  function backToHome() {
    setCompany(null);
    setError('');
  }

  if (checkingSession) return <p>Cargando...</p>;
  if (!user) return <LoginPage onLogin={setUser} />;

  return (
    <>
      <Header tab={tab} onTabChange={setTab} user={user} onLogout={handleLogout} />
      <main>
        {tab === 'analizar' && (
          <>
            {!company && <AnalyzeIntro />}
            <SearchBar onSearch={handleSearch} loading={loading} value={searched} />
            {loading && <p>Cargando…</p>}
            {error && (
              <p role="alert" className="search-error">
                {error}
              </p>
            )}
            {company && (
              <>
                <button type="button" className="link-button back-home" onClick={backToHome}>
                  ← Volver al inicio
                </button>
                <CompanyCard company={company} />
              </>
            )}
            {!company && !loading && (
              <AnalyzeHome onAnalyze={handleSearch} onGoMap={() => setTab('mapa')} />
            )}
          </>
        )}
        {tab === 'mapa' && <MapPage />}
        {tab === 'leads' && <LeadsPage />}
        {tab === 'equipo' && user.role === 'jefe' && <TeamPage />}
      </main>
    </>
  );
}