import { useEffect, useState } from 'react';
import { addLead, getMyLeads } from '../services/api';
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

export default function CompanyCard({ company }) {
  const [saveState, setSaveState] = useState('idle'); // idle | saving | saved | duplicate | error
  const [saveError, setSaveError] = useState('');

  // Al abrir la ficha miramos si la empresa ya está en mis leads
  useEffect(() => {
    let active = true;
    setSaveState('idle');
    setSaveError('');
    getMyLeads()
      .then((leads) => {
        if (active && leads.some((lead) => lead.domain === company.domain)) {
          setSaveState('duplicate');
        }
      })
      .catch(() => {}); // si falla, el botón sigue funcionando y el back avisa del duplicado
    return () => {
      active = false;
    };
  }, [company.domain]);

  async function handleSaveLead() {
    setSaveState('saving');
    setSaveError('');
    try {
      await addLead(company.domain);
      setSaveState('saved');
    } catch (err) {
      if (err.message.toLowerCase().includes('ya está')) {
        setSaveState('duplicate');
      } else {
        setSaveState('error');
        setSaveError(err.message);
      }
    }
  }

  const percent = Math.round(company.purchase_probability * 100);
  const status = company.is_target ? 'target' : 'not-target';

  const buttonLabel =
    saveState === 'saving'
      ? 'Guardando...'
      : saveState === 'saved'
        ? 'Guardado en mis leads'
        : saveState === 'duplicate'
          ? 'Ya está en tus leads'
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
          disabled={saveState === 'saving' || saveState === 'saved' || saveState === 'duplicate'}
          onClick={handleSaveLead}
        >
          {buttonLabel}
        </button>
        {saveState === 'error' && saveError && (
          <p role="alert" className="save-lead-error">
            {saveError}
          </p>
        )}
      </div>
    </article>
  );
}