import { useEffect, useState } from 'react';
import './SearchBar.css';

// value: lo último que se analizó (por ejemplo, al tocar una empresa de la lista de abajo)
export default function SearchBar({ onSearch, loading, value = '' }) {
  const [domain, setDomain] = useState(value);

  useEffect(() => {
    setDomain(value);
  }, [value]);

  function handleSubmit(event) {
    event.preventDefault();
    const value = domain.trim();
    if (value) {
      onSearch(value);
    }
  }

  return (
    <form className="search" onSubmit={handleSubmit}>
      <label htmlFor="domain" className="search-label">
        Dominio de la empresa
      </label>
      <div className="search-row">
        <input
          id="domain"
          className="search-input"
          type="text"
          value={domain}
          onChange={(event) => setDomain(event.target.value)}
          placeholder="empresa.es"
          autoComplete="off"
          maxLength={253}
        />
        <button
          type="submit"
          className="search-button"
          disabled={loading || !domain.trim()}
        >
          {loading ? 'Analizando…' : 'Analizar'}
        </button>
      </div>
    </form>
  );
}
