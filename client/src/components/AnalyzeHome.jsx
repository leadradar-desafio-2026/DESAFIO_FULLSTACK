import { useEffect, useState } from 'react';
import OwnerTag from './OwnerTag';
import Skeleton, { SkeletonArea } from './Skeleton';
import { getCompany, getCompanyList, getProvinces } from '../services/api';
import '../styles/analyze-home.css';

// Un ejemplo de cada caso: objetivo con mucho valor, objetivo de otra zona y no objetivo
const EXAMPLES = ['gestoria-benesol.example', 'panificadora-viter.example', 'academia-dobedra.example'];

function millions(amount) {
  return (amount / 1e6).toLocaleString('es-ES', { maximumFractionDigits: 2 }) + ' M€';
}

function euros(amount) {
  return amount.toLocaleString('es-ES', { useGrouping: 'always' }) + ' €';
}

// Texto de arriba de la pantalla Analizar (va encima del buscador)
export function AnalyzeIntro() {
  return (
    <header className="home-intro">
      <h1>Analizar empresa</h1>
      <p>
        Escribe el dominio y te decimos si es cliente objetivo, qué plan ofrecerle y cuánto puede
        valer al año.
      </p>
    </header>
  );
}

// La forma del resumen mientras llegan los datos: cifras, ejemplos y las 5 mejores
function AnalyzeHomeSkeleton() {
  return (
    <SkeletonArea label="Cargando resumen…" className="home">
      <div className="home-kpis">
        <Skeleton width="170px" height="24px" />
        <Skeleton width="230px" height="24px" />
        <Skeleton width="210px" height="24px" />
      </div>
      <div className="home-examples">
        <Skeleton width="460px" height="18px" />
      </div>
      <div className="home-best-wrap">
        {/* El título no depende de los datos: se enseña ya. Las columnas usan la misma lista que las reales */}
        <h2 className="eyebrow">Las mejores ahora mismo</h2>
        <ol className="home-best" aria-hidden="true">
          {[1, 2, 3, 4, 5].map((n) => (
            <li key={n}>
              <Skeleton width="70px" height="34px" />
              <Skeleton width="90%" />
              <Skeleton width="60%" height="12px" />
              <Skeleton width="50%" />
            </li>
          ))}
        </ol>
      </div>
    </SkeletonArea>
  );
}

// Lo que se ve debajo del buscador mientras no hay ninguna empresa abierta
export default function AnalyzeHome({ onAnalyze, onGoMap }) {
  const [summary, setSummary] = useState(null);
  const [best, setBest] = useState([]);
  const [examples, setExamples] = useState([]);
  const [loaded, setLoaded] = useState(false);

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
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  if (!loaded) return <AnalyzeHomeSkeleton />;

  return (
    <section className="home" aria-label="Resumen">
      {summary && (
        <p className="home-kpis">
          <span>
            <strong>{summary.targets.toLocaleString('es-ES', { useGrouping: 'always' })}</strong> empresas objetivo
          </span>
          <span>
            <strong>{summary.qualified.toLocaleString('es-ES', { useGrouping: 'always' })}</strong> leads cualificados (≥ 50 %)
          </span>
          <span>
            <strong className="accent">{millions(summary.expectedValue)}</strong> valor esperado al año
          </span>
          <button type="button" className="link-button" onClick={onGoMap}>
            Ver en el mapa →
          </button>
        </p>
      )}

      {examples.length > 0 && (
        <p className="home-examples">
          <span>Prueba con un ejemplo:</span>
          {examples.map((company) => (
            <button
              key={company.domain}
              type="button"
              className="link-button"
              onClick={() => onAnalyze(company.domain)}
            >
              {company.name} <small>({company.is_target ? 'objetivo' : 'no objetivo'})</small>
            </button>
          ))}
        </p>
      )}

      {best.length > 0 && (
        <div className="home-best-wrap">
          <h2 className="eyebrow">Las mejores ahora mismo</h2>
          <ol className="home-best">
            {best.map((company) => (
              <li key={company.domain}>
                <button type="button" onClick={() => onAnalyze(company.domain)}>
                  <span className="home-best-prob">
                    {Math.round(company.purchase_probability * 100)} %
                  </span>
                  <strong className="home-best-name">{company.name}</strong>
                  <small>{company.domain}</small>
                  <span className="home-best-value">{euros(company.expected_value_eur)}</span>
                </button>
                <OwnerTag owner={company.owner} />
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
