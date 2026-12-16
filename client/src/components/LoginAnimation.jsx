import { useId } from 'react';
// Letra del nombre: Chakra Petch (esquinas cortadas), ensanchada e inclinada como en el vídeo de la marca
import '@fontsource/chakra-petch/700.css';
import '../styles/login-animation.css';

// Nodos de la red del escudo (coordenadas del escudo: 0-100)
const CENTER = [
  { x: 50, y: 33, r: 3.6 },
  { x: 50, y: 46, r: 3.4 },
  { x: 50, y: 59, r: 3.2 },
  { x: 50, y: 72, r: 3 },
];
const LEFT = [
  { x: 31, y: 39, r: 2.8 },
  { x: 31, y: 52, r: 2.8 },
  { x: 31, y: 65, r: 2.8 },
];
const RIGHT = [
  { x: 69, y: 39, r: 3 },
  { x: 69, y: 52, r: 3.2 },
  { x: 69, y: 65, r: 3 },
];
// Los puntitos de arriba y abajo del todo
const TIPS = [
  { x: 50, y: 21, r: 1.6 },
  { x: 50, y: 83, r: 1.8 },
];

// Cada nodo de los lados se une con los dos del centro que tiene más cerca
const LINKS = [];
for (const side of [LEFT, RIGHT]) {
  side.forEach((node, i) => {
    LINKS.push([node, CENTER[i]], [node, CENTER[i + 1]]);
  });
}
CENTER.forEach((node, i) => {
  if (CENTER[i + 1]) LINKS.push([node, CENTER[i + 1]]);
});
LINKS.push([TIPS[0], CENTER[0]], [CENTER[3], TIPS[1]]);

const SHIELD = 'M50 8 L86 21 V50 C86 72 70 86 50 94 C30 86 14 72 14 50 V21 Z';

// Logo animado del login: el escudo baja desde arriba, el nombre sube desde abajo y,
// después, el escudo "escanea" y los nodos parpadean en bucle (mismo estilo que el vídeo de la marca).
export default function LoginAnimation() {
  const id = useId().replace(/:/g, '');
  const ref = (name) => `${name}-${id}`;
  const url = (name) => `url(#${ref(name)})`;

  return (
    <svg className="login-anim" viewBox="0 0 400 440" role="img" aria-label="LeadRadar">
      <defs>
        <linearGradient id={ref('ring')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#00E5FF" />
          <stop offset="0.5" stopColor="#3A6BFF" />
          <stop offset="1" stopColor="#00F59B" />
        </linearGradient>
        <radialGradient id={ref('halo')}>
          <stop offset="0.55" stopColor="#3A6BFF" stopOpacity="0.28" />
          <stop offset="1" stopColor="#3A6BFF" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={ref('body')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0E2440" />
          <stop offset="1" stopColor="#081626" />
        </linearGradient>
        <linearGradient id={ref('scan')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#00F59B" stopOpacity="0" />
          <stop offset="0.85" stopColor="#00F59B" stopOpacity="0.35" />
          <stop offset="1" stopColor="#00F59B" stopOpacity="1" />
        </linearGradient>
        <linearGradient id={ref('swoosh')} x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor="#3A6BFF" />
          <stop offset="0.6" stopColor="#009FE3" />
          <stop offset="1" stopColor="#14CC9E" stopOpacity="0" />
        </linearGradient>
        <clipPath id={ref('clip')}>
          <path d={SHIELD} />
        </clipPath>
      </defs>

      {/* Aro: brillo, círculo de puntos y círculo de rayas que gira */}
      <g className="la-ring">
        <circle cx="200" cy="170" r="128" fill={url('halo')} />
        <circle
          cx="200"
          cy="170"
          r="122"
          fill="none"
          stroke="#A9C1D0"
          strokeOpacity="0.45"
          strokeWidth="1.5"
          strokeDasharray="1 7"
          strokeLinecap="round"
        />
        <g className="la-ring-spin">
          <circle
            cx="200"
            cy="170"
            r="138"
            fill="none"
            stroke={url('ring')}
            strokeWidth="3"
            strokeDasharray="30 9 4 9"
            strokeLinecap="round"
          />
        </g>
      </g>

      {/* Escudo: entra desde arriba */}
      <g className="la-shield">
        <g transform="translate(108 81) scale(1.84)">
          <path d={SHIELD} fill={url('body')} />
          <path
            d="M50 13 L81 24 V50 C81 69 67 81 50 88 C33 81 19 69 19 50 V24 Z"
            fill="none"
            stroke="#3A6BFF"
            strokeOpacity="0.25"
            strokeWidth="0.6"
          />

          <g clipPath={url('clip')}>
            {LINKS.map(([a, b], i) => (
              <line
                key={i}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                className="la-link"
                style={{ animationDelay: `${1.4 + (i % 5) * 0.37}s` }}
              />
            ))}
            {[...CENTER, ...LEFT, ...RIGHT, ...TIPS].map((n, i) => (
              <circle
                key={i}
                cx={n.x}
                cy={n.y}
                r={n.r}
                className={`la-node la-node--${i < 4 ? 'center' : i < 7 ? 'left' : i < 10 ? 'right' : 'tip'}`}
                style={{ animationDelay: `${1.3 + ((i * 7) % 11) * 0.29}s` }}
              />
            ))}

            {/* Línea de escaneo que baja por el escudo */}
            <g className="la-scan">
              <rect x="0" y="-14" width="100" height="14" fill={url('scan')} />
            </g>
          </g>

          {/* Borde del escudo y la luz que lo recorre */}
          <path d={SHIELD} fill="none" stroke="#3A6BFF" strokeOpacity="0.55" strokeWidth="1.4" />
          <path
            d={SHIELD}
            className="la-trace"
            pathLength="100"
            fill="none"
            stroke={url('ring')}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </g>
      </g>

      {/* Nombre: sube desde abajo; después se dibuja el subrayado */}
      <g className="la-name">
        <g transform="translate(194 376) scale(1.3 1) skewX(-22)">
          <text x="0" y="0" textAnchor="middle" className="la-name-text">
            LeadRadar
          </text>
        </g>
      </g>
      <path
        className="la-swoosh"
        pathLength="100"
        d="M350 386 C 290 404 170 404 56 402"
        fill="none"
        stroke={url('swoosh')}
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
}
