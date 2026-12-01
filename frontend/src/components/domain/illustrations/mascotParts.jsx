import { BRAND, DARK, GOLD, INK, METAL, MINT, line, shade, thin } from './mascotStyle';

export function Limb({ d, color, width = 17 }) {
  return (
    <g fill="none" strokeLinecap="round">
      <path d={d} stroke={INK} strokeWidth={width + 6} />
      <path d={d} stroke={color} strokeWidth={width} />
    </g>
  );
}

export function Hand({ x, y, skin }) {
  return (
    <g>
      <circle cx={x} cy={y} r="9.5" fill={skin} {...thin} />
      <path
        d={`M${x - 4} ${y + 3.5}q4 3 8 0`}
        fill="none"
        stroke={shade(skin, -0.35)}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </g>
  );
}

export function Boot({ x }) {
  return (
    <g>
      <path d={`M${x - 14} 243v-5q0-10 12-10h5q11 0 11 10v5z`} fill={DARK} {...thin} />
      <rect x={x - 16} y="240" width="32" height="7" rx="3.5" fill={shade(DARK, 0.4)} {...thin} />
    </g>
  );
}

function Check({ x, y, color = '#fff', size = 1 }) {
  return (
    <path
      d={`M${x - 3.5 * size} ${y}l${2.6 * size} ${2.6 * size}l${5 * size} ${-5 * size}`}
      fill="none"
      stroke={color}
      strokeWidth={2.4 * size}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

export function Belt() {
  return (
    <g>
      <rect x="91" y="181.5" width="18" height="16" rx="4" fill={GOLD} {...thin} />
      <rect x="97" y="186.5" width="6" height="6" rx="1.5" fill="#7a4b2e" />
    </g>
  );
}

export function Wrench() {
  return (
    <g transform="rotate(-28 53 190)">
      <rect x="48" y="150" width="10" height="58" rx="5" fill={METAL} {...thin} />
      <path d="M40 152a13 13 0 1 1 26 0h-7v-9h-12v9z" fill={METAL} {...thin} />
      <rect x="47" y="196" width="12" height="14" rx="4" fill="#ff6b5b" {...thin} />
    </g>
  );
}

export function Helmet({ color }) {
  return (
    <g>
      <path d="M52 68C52 33 74 20 100 20s48 13 48 48z" fill={color} {...line} />
      <path d="M58 66C58 42 68 30 82 25C72 36 69 50 71 66z" fill={shade(color, -0.18)} />
      <rect x="94" y="21" width="12" height="45" rx="5" fill={shade(color, 0.3)} {...thin} />
      <path
        d="M116 30q16 6 22 22"
        fill="none"
        stroke="#fff"
        strokeWidth="4"
        strokeLinecap="round"
        opacity="0.6"
      />
      <path
        d="M41 67Q100 56 159 67q4 9-5 10Q100 68 46 77q-9-1-5-10z"
        fill={shade(color, -0.1)}
        {...line}
      />
    </g>
  );
}

export function Sideburns({ color }) {
  return (
    <g fill={color}>
      <path d="M55 86Q53 64 68 60l3 20z" />
      <path d="M145 86Q147 64 132 60l-3 20z" />
    </g>
  );
}

export function PassportCard({ skin }) {
  return (
    <g transform="rotate(8 174 93)">
      <rect x="146" y="72" width="56" height="40" rx="7" fill="#fff" />
      <path d="M146 79a7 7 0 0 1 7-7h42a7 7 0 0 1 7 7v5h-56z" fill={BRAND} />
      <circle cx="160" cy="98" r="7.5" fill={skin} {...thin} strokeWidth="2" />
      <path d="M152.5 98a7.5 7.5 0 0 1 15 0z" fill={GOLD} />
      <path
        d="M173 95h21M173 102h14"
        fill="none"
        stroke={METAL}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <rect x="146" y="72" width="56" height="40" rx="7" fill="none" {...line} />
      <circle cx="200" cy="74" r="10" fill={MINT} {...thin} />
      <Check x={200.5} y={74} size={1.15} />
    </g>
  );
}
