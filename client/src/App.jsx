import { useEffect, useState } from 'react';
import Header from './components/Header';
import SearchBar from './components/SearchBar';
import CompanyCard from './components/CompanyCard';
import CompanyCardSkeleton from './components/CompanyCardSkeleton';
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

  // Botón "atrás" del navegador: si hay una ficha abierta, la cierra y vuelve al inicio
  useEffect(() => {
    function handleBack() {
      setCompany(null);
      setError('');
    }
    window.addEventListener('popstate', handleBack);
    return () => window.removeEventListener('popstate', handleBack);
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
      // Apuntamos la ficha en el historial: así "atrás" vuelve al inicio en vez de salir de la web.
      // Si ya había una ficha abierta, la sustituimos para no acumular pasos.
      if (window.history.state?.ficha) {
        window.history.replaceState({ ficha: true }, '');
      } else {
        window.history.pushState({ ficha: true }, '');
      }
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
    // Si la ficha está en el historial, "atrás" la cierra (lo hace handleBack); si no, la cerramos aquí
    if (window.history.state?.ficha) {
      window.history.back();
    } else {
      setCompany(null);
      setError('');
    }
  }

  // Pulsar "Analizar" estando ya en Analizar te devuelve al inicio
  function handleTabChange(next) {
    if (next === 'analizar' && tab === 'analizar') {
      backToHome();
    }
    setTab(next);
  }

  if (checkingSession) return <p className="muted app-loading">Cargando...</p>;
  if (!user) return <LoginPage onLogin={setUser} />;

  return (
    <>
      <Header tab={tab} onTabChange={handleTabChange} user={user} onLogout={handleLogout} />
      <main>
        {tab === 'analizar' && (
          <>
            {!company && <AnalyzeIntro />}
            {/* Con una ficha abierta: "Volver" a la izquierda y el buscador en el centro */}
            <div className={company ? 'analyze-top analyze-top--ficha' : 'analyze-top'}>
              {company && (
                <button type="button" className="link-button back-home" onClick={backToHome}>
                  ← Volver al inicio
                </button>
              )}
              {/* Con la ficha abierta el buscador queda limpio: el nombre ya se ve en la ficha */}
              <SearchBar
                onSearch={handleSearch}
                loading={loading}
                value={company ? '' : searched}
                placeholder={company ? 'Analizar otra empresa…' : undefined}
              />
              {error && (
                <p role="alert" className="search-error">
                  {error}
                </p>
              )}
            </div>
            {loading && <CompanyCardSkeleton />}
            {company && <CompanyCard company={company} />}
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