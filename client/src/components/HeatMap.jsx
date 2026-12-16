import { geoPath } from 'd3-geo';
import { geoConicConformalSpain } from 'd3-composite-projections';
import { feature } from 'topojson-client';
import spain from 'es-atlas/es/provinces.json';

const WIDTH = 600;
const HEIGHT = 500;

// De poco valor (azul de la marca) a mucho valor (amarillo)
export const COLORS = ['#0f3a52', '#00648f', '#009fe3', '#fbba05'];
const EMPTY = '#0c2c40';

const provinces = feature(spain, spain.objects.provinces);

// Código y nombre de cada provincia, para el selector del panel (en el móvil es más cómodo que tocar el mapa)
export const PROVINCES = provinces.features.map((p) => ({ code: p.id, name: p.properties.name }));
const projection = geoConicConformalSpain().fitSize([WIDTH, HEIGHT], provinces);
const drawPath = geoPath(projection);

// Mezcla dos colores "#rrggbb" según t (0 = el primero, 1 el segundo)
function mix(from, to, t) {
  const a = from.match(/\w\w/g).map((h) => parseInt(h, 16));
  const b = to.match(/\w\w/g).map((h) => parseInt(h, 16));
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`;
}

// Convierte un valor (0 ... max) en un color de la escala
function colorFor(value, max) {
  if (!value || !max) {
    return EMPTY;
  }

  const t = 0.25 + 0.75 * Math.sqrt(value / max);
  const scaled = t * (COLORS.length - 1);
  const i = Math.min(COLORS.length - 2, Math.floor(scaled));
  return mix(COLORS[i], COLORS[i + 1], scaled - i);
}

export default function HeatMap({ totals, selectedCode, onSelect }) {
  const max = Math.max(0, ...Object.values(totals).map((total) => total.expectedValue));

  return (
    <svg
      className="heatmap"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="img"
      aria-label="Mapa de calor por provincias"
    >
      {provinces.features.map((province) => {
        const total = totals[province.id];
        const isSelected = province.id === selectedCode;

        return (
          <path
            key={province.id}
            className={isSelected ? 'province selected' : 'province'}
            d={drawPath(province)}
            fill={colorFor(total?.expectedValue, max)}
            onClick={() =>
              onSelect?.({ code: province.id, name: province.properties.name })
            }
          >
            <title>
              {province.properties.name}:{' '}
              {total
                ? `${total.companies} ${total.companies === 1 ? 'empresa' : 'empresas'} · ${total.expectedValue.toLocaleString('es-ES', { useGrouping: 'always' })} €`
                : 'sin empresas objetivo'}
            </title>
          </path>
        );
      })}
      <path className="composition-border" d={projection.getCompositionBorders()} />
    </svg>
  );
}