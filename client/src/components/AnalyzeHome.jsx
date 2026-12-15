import { useEffect, useState } from 'react';
import OwnerTag from './OwnerTag';
import { getCompany, getCompanyList, getProvinces } from '../services/api';
import '../styles/analyze-home.css';

// Un ejemplo de cada caso: objetivo con mucho valor, objetivo de otra zona y no objetivo
const EXAMPLES = ['gestoria-benesol.example', 'panificadora-viter.example', 'academia-dobedra.example'];

function millions(amount) {
  return (amount / 1e6).toLocaleString('es-ES', { maximumFractionDigits: 2 }) + ' M€';
}

function euros(amount) {
  return amount.toLocaleString('es-ES') + ' €';
}

// Texto de arriba de la pantalla Analizar (va encima del buscador)
export function AnalyzeIntro() {
  return (
    <header className="home-intro">
      <h1>¿A quién llamamos hoy?</h1>
      <p>
        Escribe el dominio de una empresa y te decimos si es cliente objetivo, qué plan ofrecerle y
        cuánto puede valer al año. Los datos vienen del modelo del equipo de Data.
      </p>
    </header>
  );
}

// Lo que se ve debajo del buscador mientras no hay ninguna empresa abierta
export default function AnalyzeHome({ onAnalyze, onGoMap }) {
  const [summary, setSummary] = useState(null);
  const [best, setBest] = useState([]);
  const [examples, setExamples] = useState([]);

  useEffect(() => {
    let active = true;
    // Cada parte se pinta si llega; si una falla, el resto de la pantalla sigue funcionando
    Promise.allSettled([
      getCompanyList({ sort: 'purchase_probability', limit: 20 }),
      getCompanyList({ minProb: 0.5, limit: 20 }),
      getProvinces(),
      Promise.all(EXAMPLES.map((domain) => getCompany(domain))),
    ]).then(([top, qualified, provinces, samples]) => {
      if (!active) return;
      if (top.status === 'fulfilled' && qualified.status === 'fulfilled' && provinces.status === 'fulfilled') {
        setSummary({
          targets: top.value.total,
          qualified: qualified.value.total,
          expectedValue: Object.values(provinces.value).reduce((sum, t) => sum + t.expectedValue, 0),
        });
      }
      if (top.status === 'fulfilled') setBest(top.value.items.slice(0, 5));
      if (samples.status === 'fulfilled') setExamples(samples.value);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="home" aria-label="Resumen">
      {summary && (
        <div className="home-kpis">
          <div className="home-kpi">
            <strong>{summary.targets.toLocaleString('es-ES')}</strong>
            <span>empresas objetivo</span>
          </div>
          <div className="home-kpi">
            <strong>{summary.qualified.toLocaleString('es-ES')}</strong>
            <span>leads cualificados (≥ 50 %)</span>
          </div>
          <div className="home-kpi">
            <strong className="accent">{millions(summary.expectedValue)}</strong>
            <span>valor esperado al año</span>
          </div>
          <button type="button" className="home-map-link" onClick={onGoMap}>
            Ver en el mapa →
          </button>
        </div>
      )}

      <div className="home-columns">
        {best.length > 0 && (
          <div className="home-box">
            <h2>Mejores oportunidades</h2>
            <p className="home-hint">Las empresas con más probabilidad de compra. Toca una para ver su ficha.</p>
            <ol className="home-best">
              {best.map((company) => (
                <li key={company.domain}>
                  <button type="button" onClick={() => onAnalyze(company.domain)}>
                    <span className="home-best-name">
                      <strong>{company.name}</strong>
                      <small>{company.domain}</small>
                    </span>
                    <span className="home-best-value">
                      <strong>{Math.round(company.purchase_probability * 100)} %</strong>
                      <small>{euros(company.expected_value_eur)}</small>
                    </span>
                  </button>
                  <OwnerTag owner={company.owner} />
                </li>
              ))}
            </ol>
          </div>
        )}

        {examples.length > 0 && (
          <div className="home-box">
            <h2>Prueba con un ejemplo</h2>
            <p className="home-hint">Un caso de cada tipo, para ver qué responde la app.</p>
            <div className="home-examples">
              {examples.map((company) => (
                <button
                  key={company.domain}
                  type="button"
                  className={`home-example ${company.is_target ? '' : 'home-example--no'}`}
                  onClick={() => onAnalyze(company.domain)}
                >
                  <span className="home-example-tag">
                    {company.is_target
                      ? `Objetivo · ${Math.round(company.purchase_probability * 100)} %`
                      : 'No objetivo'}
                  </span>
                  <strong>{company.name}</strong>
                  <small>{company.domain}</small>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
