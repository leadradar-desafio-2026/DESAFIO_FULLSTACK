import Logo from './Logo';
import './Header.css';

const BASE_TABS = [
  { id: 'analizar', label: 'Analizar' },
  { id: 'mapa', label: 'Mapa' },
  { id: 'leads', label: 'Mis leads' },
];

export default function Header({ tab, onTabChange, user, onLogout }) {
  const tabs =
    user?.role === 'jefe'
      ? [...BASE_TABS, { id: 'equipo', label: 'Equipo' }]
      : BASE_TABS;

  return (
    <header className="header">
      <div className="header-brand">
        <Logo size={30} />
        LeadRadar
      </div>

      <nav className="header-tabs" aria-label="Secciones">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            className={item.id === tab ? 'header-tab header-tab--active' : 'header-tab'}
            aria-pressed={item.id === tab}
            onClick={() => onTabChange(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      {user && (
        <div className="header-user">
          <span className="header-username">{user.name}</span>
          <button type="button" className="header-logout" onClick={onLogout}>
            Cerrar sesión
          </button>
        </div>
      )}
    </header>
  );
}
