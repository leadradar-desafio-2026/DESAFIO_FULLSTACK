import { useState } from 'react';
import './SearchBar.css';

const EXAMPLES = ['gestoria-benesol.example', 'panificadora-viter.example', 'academia-dobedra.example'];

export default function SearchBar({ onSearch, loading }) {
  const [domain, setDomain] = useState('');

  function handleSubmit(event) {
    event.preventDefault();
    const value = domain.trim();
    if (value) {
      onSearch(value);
    }
  }

  function handleExample(example) {
    setDomain(example);
    onSearch(example);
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

      <p className="search-examples">
        Prueba con:{' '}
        {EXAMPLES.map((example) => (
          <button
            key={example}
            type="button"
            className="search-chip"
            onClick={() => handleExample(example)}
            disabled={loading}
          >
            {example}
          </button>
        ))}
      </p>
    </form>
  );
}
