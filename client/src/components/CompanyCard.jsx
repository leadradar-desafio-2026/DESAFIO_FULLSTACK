import { useEffect, useState } from 'react';
import { addLead, getCompanyOwner } from '../services/api';
import OwnerTag from './OwnerTag';
import './CompanyCard.css';

const MAIL = {
  m365: 'Microsoft 365',
  exchange_onprem: 'Exchange en servidor propio',
  google: 'Google Workspace',
  other: 'Otro',
};

const COMPETITOR = {
  mimecast: 'Mimecast',
  barracuda: 'Barracuda',
  trend_micro: 'Trend Micro',
  sophos: 'Sophos',
  other: 'Otro',
};

const SEGMENT = {
  maduro: 'Microsoft maduro desprotegido',
  digital: 'Digital pero vulnerable',
  legacy: 'Legacy on-premise',
  competencia: 'Cliente de la competencia',
  fuera: 'Fuera de objetivo',
};

const PLAN = {
  plan_1_business: 'Plan 1 Business',
  plan_2_enterprise: 'Plan 2 Enterprise',
  plan_3_enterprise_backup: 'Plan 3 Enterprise Backup',
  plan_4_compliance_awareness: 'Plan 4 Compliance & Awareness',
};

function euros(amount) {
  return amount.toLocaleString('es-ES') + ' €';
}

// onSaved: aviso opcional para que la pantalla de fuera refresque quién lleva cada empresa
export default function CompanyCard({ company, onSaved }) {
  const [saveState, setSaveState] = useState('idle'); // idle | saving | saved | taken | error
  const [saveError, setSaveError] = useState('');
  // Quién la lleva: undefined = cargando, null = libre, { name, status, mine } = la lleva alguien
  const [owner, setOwner] = useState(undefined);

  function loadOwner(active = () => true) {
    return getCompanyOwner(company.domain)
      .then((data) => {
        if (!active()) return;
        setOwner(data.owner);
        setSaveState(data.owner ? 'taken' : 'idle');
      })
      .catch(() => {
        if (active()) setOwner(null); // si falla, el botón sigue funcionando y el back avisa
      });
  }

  // Al abrir la ficha miramos si la empresa ya la lleva alguien (tú u otro comercial)
  useEffect(() => {
    let active = true;
    setSaveState('idle');
    setSaveError('');
    setOwner(undefined);
    loadOwner(() => active);
    return () => {
      active = false;
    };
  }, [company.domain]);

  async function handleSaveLead() {
    setSaveState('saving');
    setSaveError('');
    try {
      const lead = await addLead(company.domain);
      setOwner({ name: '', status: lead.status, mine: true });
      setSaveState('saved');
      onSaved?.();
    } catch (err) {
      setSaveState('error');
      setSaveError(err.message);
      loadOwner(); // por si otro comercial la ha guardado justo antes
    }
  }

  const percent = Math.round(company.purchase_probability * 100);
  const status = company.is_target ? 'target' : 'not-target';

  const buttonLabel =
    saveState === 'saving'
      ? 'Guardando...'
      : saveState === 'saved'
        ? 'Guardado en mis leads'
        : owner?.mine
          ? 'Ya está en tus leads'
          : owner
            ? 'Ya la lleva otro comercial'
            : 'Guardar en mis leads';

  return (
    <article className={`company-card company-card--${status}`}>
      <div className="company-head">
        <div className="company-gauge" style={{ '--percent': `${percent}%` }}>
          <div className="company-gauge-inner">
            <strong className="company-gauge-value">{percent} %</strong>
            <small className="company-gauge-label">prob. compra</small>
          </div>
        </div>

        <div>
          <h2 className="company-name">{company.name}</h2>
          <p className="company-meta">
            {company.domain} · {company.employees} empleados
          </p>
          <span className="company-badge">
            {SEGMENT[company.segment] || company.segment}
          </span>
        </div>
      </div>

      <dl className="company-facts">
        <div className="company-fact">
          <dt className="company-fact-label">Correo</dt>
          <dd className="company-fact-value">
            {MAIL[company.mail_provider] || company.mail_provider}
          </dd>
        </div>
        <div className="company-fact">
          <dt className="company-fact-label">Competidor</dt>
          <dd className="company-fact-value">
            {company.competitor ? COMPETITOR[company.competitor] : 'Ninguno'}
          </dd>
        </div>
        <div className="company-fact">
          <dt className="company-fact-label">Plan recomendado</dt>
          <dd className="company-fact-value">
            {company.recommended_plan
              ? PLAN[company.recommended_plan] || company.recommended_plan
              : '—'}
          </dd>
        </div>
        <div className="company-fact">
          <dt className="company-fact-label">Valor esperado / año</dt>
          <dd className="company-fact-value company-fact-value--accent">
            {euros(company.expected_value_eur)}
          </dd>
        </div>
      </dl>

      <div className="company-details">
        <section>
          <h3 className="company-section-title">Por qué</h3>
          <ul className="company-reasons">
            {company.top_reasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        </section>

        <section className="sales-tip">
          <h3 className="company-section-title">Cómo venderle</h3>
          <p>{company.sales_tip}</p>
        </section>
      </div>

      <div className="company-actions">
        <button
          type="button"
          className={`save-lead-btn save-lead-btn--${saveState}`}
          disabled={owner === undefined || Boolean(owner) || saveState === 'saving'}
          onClick={handleSaveLead}
        >
          {buttonLabel}
        </button>
        {owner !== undefined && (
          <span className="company-owner">
            <span className="company-owner-label">Comercial</span>
            <OwnerTag owner={owner} />
          </span>
        )}
        {saveState === 'error' && saveError && (
          <p role="alert" className="save-lead-error">
            {saveError}
          </p>
        )}
      </div>
    </article>
  );
}