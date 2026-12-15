import '../styles/owner-tag.css';

const STATUS = {
  pendiente: 'Pendiente',
  llamado: 'Llamado',
  interesado: 'Interesado',
  descartado: 'Descartado',
};

// Quién lleva la empresa y en qué estado está: "Libre", "Tú · Llamado" o "Ana · Interesado"
export default function OwnerTag({ owner }) {
  if (!owner) {
    return <span className="owner-tag owner-tag--free">Libre</span>;
  }
  return (
    <span className={`owner-tag owner-tag--${owner.status}`}>
      {owner.mine ? 'Tú' : owner.name} · {STATUS[owner.status] || owner.status}
    </span>
  );
}
