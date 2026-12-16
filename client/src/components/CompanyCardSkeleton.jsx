import Skeleton, { SkeletonArea } from './Skeleton';
import './CompanyCard.css';

// La forma de la ficha mientras se analiza la empresa.
// Usa las mismas clases de layout que CompanyCard: así cada bloque cae donde caerá el dato real.
export default function CompanyCardSkeleton() {
  return (
    <SkeletonArea label="Analizando empresa…">
      <div className="company-card">
        <div className="company-main">
          {/* Etiqueta, dominio, nombre grande y línea de segmento */}
          <div className="company-head">
            <Skeleton width="120px" height="22px" />
            <Skeleton width="180px" height="16px" />
            <Skeleton width="65%" height="44px" />
            <Skeleton width="280px" height="16px" />
          </div>

          {/* Las tres cifras */}
          <div className="company-kpis">
            {[1, 2, 3].map((n) => (
              <div key={n}>
                <Skeleton width="100px" height="12px" />
                <Skeleton width="70%" height="40px" />
              </div>
            ))}
          </div>

          {/* "Por qué" y "Cómo venderle" */}
          <div className="company-details">
            <div className="skeleton-stack">
              <Skeleton width="80px" height="12px" />
              <Skeleton width="95%" />
              <Skeleton width="85%" />
              <Skeleton width="90%" />
            </div>
            <div className="sales-tip skeleton-stack">
              <Skeleton width="110px" height="12px" />
              <Skeleton />
              <Skeleton width="92%" />
              <Skeleton width="60%" />
            </div>
          </div>
        </div>

        {/* Columna de la derecha: comercial, botón y datos */}
        <div className="company-aside">
          <div className="company-actions">
            <Skeleton width="90px" height="12px" />
            <Skeleton width="140px" height="16px" />
            <Skeleton height="50px" />
          </div>
          <div className="skeleton-stack">
            <Skeleton width="140px" height="12px" />
            <Skeleton height="20px" />
            <Skeleton height="20px" />
            <Skeleton height="20px" />
          </div>
        </div>
      </div>
    </SkeletonArea>
  );
}
