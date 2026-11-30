import { BRAND, DARK, GOLD, INK, METAL, line, shade, thin } from './mascotStyle';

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
      <path
        d={`M${x - 6} 233h8`}
        stroke="#fff"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.35"
      />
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

export function Badge() {
  return (
    <g>
      <rect x="108" y="146" width="22" height="15" rx="4" fill="#fff" {...thin} />
      <Check x={119} y={153.5} color={BRAND} />
    </g>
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

export function Tool({ type, accent }) {
  if (type === 'wrench') {
    return (
      <g transform="rotate(-28 53 190)">
        <rect x="48" y="150" width="10" height="58" rx="5" fill={METAL} {...thin} />
        <path d="M40 152a13 13 0 1 1 26 0h-7v-9h-12v9z" fill={METAL} {...thin} />
        <path d="M51 160v38" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
        <rect x="47" y="196" width="12" height="14" rx="4" fill={accent} {...thin} />
      </g>
    );
  }
  if (type === 'drill') {
    return (
      <g>
        <rect x="2" y="167" width="18" height="7" rx="3" fill={METAL} {...thin} />
        <rect x="16" y="163" width="11" height="15" rx="3" fill={DARK} {...thin} />
        <rect x="45" y="176" width="14" height="30" rx="5" fill={DARK} {...thin} />
        <rect x="41" y="202" width="22" height="11" rx="4" fill={accent} {...thin} />
        <rect x="24" y="159" width="40" height="23" rx="10" fill={accent} {...thin} />
        <rect x="31" y="164" width="20" height="5" rx="2.5" fill="#fff" opacity="0.55" />
        <circle cx="56" cy="171" r="2.6" fill={DARK} />
      </g>
    );
  }
  if (type === 'roller') {
    return (
      <g>
        <path d="M53 186L47 154L30 143" fill="none" {...line} strokeWidth="8" />
        <path
          d="M53 186L47 154L30 143"
          fill="none"
          stroke={METAL}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M18 141v9a3.5 3.5 0 0 0 7 0v-9" fill={accent} {...thin} />
        <rect x="5" y="123" width="48" height="20" rx="10" fill={accent} {...thin} />
        <rect x="12" y="127" width="30" height="4.5" rx="2.25" fill="#fff" opacity="0.6" />
        <rect x="47" y="180" width="12" height="24" rx="5" fill={DARK} {...thin} />
      </g>
    );
  }
  if (type === 'spray') {
    return (
      <g>
        <circle cx="20" cy="150" r="2.4" fill={accent} opacity="0.7" />
        <circle cx="14" cy="158" r="1.8" fill={accent} opacity="0.5" />
        <circle cx="15" cy="143" r="1.6" fill={accent} opacity="0.5" />
        <rect x="27" y="152" width="13" height="7" rx="2" fill={DARK} {...thin} />
        <path d="M43 162q-6 8 1 13" fill="none" {...line} strokeWidth="4.5" />
        <rect x="37" y="148" width="25" height="14" rx="4" fill={DARK} {...thin} />
        <rect x="45" y="160" width="14" height="10" fill="#fff" {...thin} />
        <rect x="40" y="168" width="26" height="40" rx="9" fill={accent} {...thin} />
        <rect x="45" y="180" width="16" height="14" rx="3" fill="#fff" opacity="0.75" />
      </g>
    );
  }
  return null;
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
      <circle cx="76" cy="49" r="8.5" fill={BRAND} {...thin} />
      <Check x={76.5} y={49} />
      <path
        d="M41 67Q100 56 159 67q4 9-5 10Q100 68 46 77q-9-1-5-10z"
        fill={shade(color, -0.1)}
        {...line}
      />
    </g>
  );
}

export function Cap({ color }) {
  return (
    <g>
      <path d="M55 70C55 37 76 25 100 25s45 12 45 45z" fill={color} {...line} />
      <path d="M61 68C61 46 70 34 84 29C74 40 71 54 73 68z" fill={shade(color, -0.18)} />
      <path
        d="M100 26v40M100 26c-12 8-17 22-18 40M100 26c12 8 17 22 18 40"
        fill="none"
        stroke={shade(color, -0.28)}
        strokeWidth="2.2"
      />
      <circle cx="100" cy="25" r="4.5" fill={shade(color, -0.2)} {...thin} />
      <circle cx="118" cy="49" r="8" fill="#fff" {...thin} />
      <Check x={118.5} y={49} color={shade(color, -0.25)} />
      <path
        d="M56 66Q100 55 144 66q24 2 30 12q-22 6-42-2Q100 67 60 74q-9-2-4-8z"
        fill={shade(color, -0.14)}
        {...line}
      />
    </g>
  );
}

export function Hair({ color, full }) {
  if (full) {
    return (
      <path
        d="M55 84C51 48 74 33 101 33c27 0 48 16 44 51c-6-14-18-22-30-21c-8-8-25-8-35 0c-11 0-20 8-25 21z"
        fill={color}
        {...line}
      />
    );
  }
  return (
    <g fill={color}>
      <path d="M55 86Q53 64 68 60l3 20z" />
      <path d="M145 86Q147 64 132 60l-3 20z" />
    </g>
  );
}

export function HijabBack({ color }) {
  return (
    <g>
      <path
        d="M100 26C63 26 46 54 47 88c1 24 3 40-5 58q58 18 116 0c-8-18-6-34-5-58c1-34-16-62-53-62z"
        fill={color}
        {...line}
      />
      <path d="M55 74c-5 26-3 50-5 70q8 3 16 5c-8-22-9-48-11-75z" fill={shade(color, -0.16)} />
      <path
        d="M62 112q10 28 38 28q28 0 40-30"
        fill="none"
        stroke={shade(color, -0.3)}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M120 33q20 8 27 32"
        fill="none"
        stroke="#fff"
        strokeWidth="4"
        strokeLinecap="round"
        opacity="0.45"
      />
    </g>
  );
}

export function HijabBand({ color }) {
  return (
    <g>
      <path d="M63 86C63 62 80 53 100 53s37 9 37 33c-9-13-21-19-37-19s-28 6-37 19z" fill={color} />
      <path d="M63 86c9-13 21-19 37-19s28 6 37 19" fill="none" {...thin} />
      <path
        d="M76 62q24-10 48 0"
        fill="none"
        stroke={shade(color, -0.25)}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="139" cy="118" r="4" fill={GOLD} {...thin} />
    </g>
  );
}
