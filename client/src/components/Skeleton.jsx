import '../styles/loading.css';

// Un bloque gris con la onda de carga. Con varios se dibuja la forma de lo que va a aparecer.
// width / height: cualquier medida CSS ('60%', '24px'...). Sin ellas, ocupa todo el ancho y una línea de texto.
export default function Skeleton({ width, height, className = '' }) {
  return (
    <span
      className={`skeleton ${className}`}
      style={{ width, height }}
      aria-hidden="true"
    />
  );
}

// Envuelve los bloques de una pantalla que carga. Los bloques no dicen nada a un lector
// de pantalla, así que aquí se anuncia con palabras qué se está cargando.
export function SkeletonArea({ label = 'Cargando…', className = '', children }) {
  return (
    <div className={`skeleton-area ${className}`} role="status" aria-busy="true">
      <span className="skeleton-label">{label}</span>
      {children}
    </div>
  );
}

// Filas fantasma para listas y tablas (Mis leads, Equipo, empresas de una provincia...)
export function SkeletonRows({ rows = 5, height = '44px', label }) {
  return (
    <SkeletonArea label={label}>
      <div className="skeleton-rows">
        {Array.from({ length: rows }, (_, i) => (
          <Skeleton key={i} height={height} />
        ))}
      </div>
    </SkeletonArea>
  );
}

// Para cargas pequeñas sin forma conocida: un círculo que gira y, si se quiere, un texto al lado
export function Spinner({ label = 'Cargando…', showLabel = false }) {
  return (
    <span className="spinner-wrap" role="status">
      <span className="spinner" aria-hidden="true" />
      <span className={showLabel ? 'spinner-text' : 'skeleton-label'}>{label}</span>
    </span>
  );
}
