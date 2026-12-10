import { useState } from 'react';

const EXAMPLES = ['talleres-norte.es', 'clinica-levante.es', 'papeleria-sol.es'];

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
    <form onSubmit={handleSubmit}>
      <label htmlFor="domain">Dominio de la empresa</label>
      <input
        id="domain"
        type="text"
        value={domain}
        onChange={(event) => setDomain(event.target.value)}
        placeholder="empresa.es"
        autoComplete="off"
        maxLength={253}
      />
      <button type="submit" disabled={loading || !domain.trim()}>
        {loading ? 'Analizando…' : 'Analizar'}
      </button>

      <p>
        Prueba con:{' '}
        {EXAMPLES.map((example) => (
          <button
            key={example}
            type="button"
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
