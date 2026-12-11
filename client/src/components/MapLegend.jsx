import { COLORS } from './HeatMap';

const LABELS = ['Sin empresas objetivo', 'Valor bajo', 'Valor medio', 'Valor alto'];

export default function MapLegend() {
  return (
    <ul
      aria-label="Leyenda del mapa"
      style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', listStyle: 'none', padding: 0 }}
    >
      {COLORS.map((color, index) => (
        <li key={color} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <span style={{ width: 16, height: 16, background: color, border: '1px solid #666' }} />
          {LABELS[index]}
        </li>
      ))}
    </ul>
  );
}