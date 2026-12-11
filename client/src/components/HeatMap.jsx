import { geoPath } from 'd3-geo';
import { geoConicConformalSpain } from 'd3-composite-projections';
import { feature } from 'topojson-client';
import spain from 'es-atlas/es/provinces.json';

const WIDTH = 600;
const HEIGHT = 500;
export const COLORS = ['#2a2a2a', '#6b5000', '#a87c00', '#f5b400'];


const provinces = feature(spain, spain.objects.provinces);
const projection = geoConicConformalSpain().fitSize([WIDTH, HEIGHT], provinces);
const drawPath = geoPath(projection);

function colorFor(value, max) {
  if (!value || !max) {
    return COLORS[0];
  }

  const level = Math.ceil((value / max) * (COLORS.length - 1));
  return COLORS[level];
}

export default function HeatMap({ totals, onSelect }) {
  const max = Math.max(0, ...Object.values(totals).map((total) => total.expectedValue));

  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label="Mapa de calor por provincias">
      {provinces.features.map((province) => {
        const total = totals[province.id];

        return (
          <path
            key={province.id}
            d={drawPath(province)}
            fill={colorFor(total?.expectedValue, max)}
            stroke="#111"
            strokeWidth={0.5}
            onClick={() =>
              onSelect?.({ code: province.id, name: province.properties.name })
            }
          >
            <title>
              {province.properties.name}:{' '}
              {total
                ? `${total.companies} ${total.companies === 1 ? 'empresa' : 'empresas'} · ${total.expectedValue.toLocaleString('es-ES')} €`
                : 'sin empresas objetivo'}
            </title>
          </path>
        );
      })}
      <path d={projection.getCompositionBorders()} fill="none" stroke="#666" />
    </svg>
  );
}