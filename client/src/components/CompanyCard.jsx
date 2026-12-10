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
  return (
    <article>
      <h2>{company.name}</h2>
      <p>
        {company.domain} · {company.employees} empleados
      </p>
      <p>Probabilidad de compra: {Math.round(company.purchase_probability * 100)} %</p>
      <p>Correo: {MAIL[company.mail_provider] || company.mail_provider}</p>
      <p>Competidor: {company.competitor ? COMPETITOR[company.competitor] : 'Ninguno'}</p>
      <p>Valor esperado: {euros(company.expected_value_eur)} al año</p>

      <p>Segmento: {SEGMENT[company.segment] || company.segment}</p>
      <p>
        Plan recomendado:{' '}
        {company.recommended_plan
          ? PLAN[company.recommended_plan] || company.recommended_plan
          : 'Sin plan: no es objetivo'}
      </p>

      <div>
        <h3>Motivos</h3>
        <ul>
          {company.top_reasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
      </div>

      <p>
        <strong>Cómo venderle:</strong> {company.sales_tip}
      </p>
    </article>
  );
}