import { COLORS } from './HeatMap';

export default function MapLegend() {
  return (
    <div className="map-legend" aria-label="Leyenda: de menos a más valor esperado">
      <span>Menos</span>
      <span
        className="map-legend-bar"
        style={{ background: `linear-gradient(90deg, ${COLORS.join(', ')})` }}
      />
      <span>Más valor esperado</span>
    </div>
  );
}