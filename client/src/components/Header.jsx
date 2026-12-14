import './Header.css';

const TABS = [
  { id: 'analizar', label: 'Analizar' },
  { id: 'mapa', label: 'Mapa' },
];

export default function Header({ tab, onTabChange }) {
  return (
    <header className="header">
      <div className="header-brand">
        <span className="header-logo" aria-hidden="true"></span>
        LeadRadar
      </div>

      <nav className="header-tabs">
        {TABS.map((item) => (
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
    </header>
  );
}
