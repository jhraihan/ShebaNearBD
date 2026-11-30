import { cn } from '@/lib/cn';

const DARK = '#2b3467';
const METAL = '#a9b4d6';

function Tool({ type, accent }) {
  if (type === 'wrench') {
    return (
      <g transform="rotate(-24 34 158)">
        <rect x="30" y="148" width="8" height="46" rx="4" fill={METAL} />
        <path d="M24 192a10 10 0 1 0 20 0l-4-2v6h-12v-6z" fill={METAL} />
      </g>
    );
  }
  if (type === 'drill') {
    return (
      <g>
        <rect x="4" y="146" width="16" height="6" rx="3" fill={METAL} />
        <rect x="16" y="140" width="36" height="18" rx="8" fill={accent} />
        <rect x="28" y="154" width="12" height="24" rx="4" fill={DARK} />
        <circle cx="44" cy="149" r="3" fill="#fff" opacity="0.7" />
      </g>
    );
  }
  if (type === 'roller') {
    return (
      <g>
        <path
          d="M34 160v20h-12v6"
          fill="none"
          stroke={DARK}
          strokeWidth="4"
          strokeLinecap="round"
        />
        <rect x="2" y="184" width="40" height="14" rx="7" fill={accent} />
      </g>
    );
  }
  if (type === 'spray') {
    return (
      <g>
        <rect x="20" y="138" width="22" height="12" rx="4" fill={DARK} />
        <path d="M18 142h-8" stroke={DARK} strokeWidth="4" strokeLinecap="round" />
        <rect x="22" y="148" width="20" height="34" rx="7" fill={accent} />
        <rect x="26" y="156" width="12" height="10" rx="3" fill="#fff" opacity="0.6" />
      </g>
    );
  }
  return null;
}

function Headwear({ type, color, hair }) {
  if (type === 'helmet') {
    return (
      <g>
        <path d="M80 26c-19 0-33 13-34 32h68c-1-19-15-32-34-32z" fill={color} />
        <rect x="40" y="54" width="80" height="9" rx="4.5" fill={color} />
        <rect x="76" y="27" width="8" height="27" rx="4" fill="#fff" opacity="0.45" />
      </g>
    );
  }
  if (type === 'cap') {
    return (
      <g>
        <path d="M50 54c0-17 13-28 30-28s30 11 30 28z" fill={color} />
        <path d="M100 50c14 0 26 3 26 8s-12 4-26 2z" fill={color} />
        <circle cx="80" cy="27" r="3.5" fill="#fff" opacity="0.6" />
      </g>
    );
  }
  if (type === 'none') {
    return (
      <path d="M50 58c-1-20 12-32 30-32s31 12 30 32c-8-10-18-14-30-14s-22 4-30 14z" fill={hair} />
    );
  }
  return null;
}

export default function WorkerFigure({
  skin = '#c98b5e',
  hair = '#2b2240',
  shirt = '#2b7bf6',
  pants = '#1e2a5e',
  hat = 'helmet',
  hatColor = '#ffc23d',
  tool = 'wrench',
  toolColor = '#ff6b5b',
  wave = false,
  mustache = false,
  delay = 0,
  className,
  title,
}) {
  const hijab = hat === 'hijab';
  return (
    <svg
      viewBox="0 0 160 240"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : 'true'}
      className={cn('overflow-visible', className)}
    >
      <ellipse cx="80" cy="230" rx="46" ry="7" fill="#1e2552" opacity="0.12" />
      <g className="svg-part origin-bottom animate-sway" style={{ animationDelay: `${delay}ms` }}>
        <rect x="58" y="160" width="19" height="62" rx="9" fill={pants} />
        <rect x="83" y="160" width="19" height="62" rx="9" fill={pants} />
        <ellipse cx="66" cy="225" rx="15" ry="7" fill={DARK} />
        <ellipse cx="95" cy="225" rx="15" ry="7" fill={DARK} />

        <Tool type={tool} accent={toolColor} />
        <rect
          x="28"
          y="100"
          width="19"
          height="58"
          rx="9.5"
          fill={shirt}
          transform="rotate(12 37 104)"
        />
        <circle cx="34" cy="158" r="9" fill={skin} />

        <rect x="72" y="84" width="16" height="16" rx="6" fill={skin} />
        <rect x="45" y="94" width="70" height="76" rx="26" fill={shirt} />
        <path
          d="M70 95l10 13 10-13"
          fill="none"
          stroke="#fff"
          strokeWidth="4"
          strokeLinejoin="round"
          opacity="0.8"
        />
        <rect x="45" y="148" width="70" height="10" rx="3" fill="#8b5e3c" />
        <rect x="90" y="150" width="16" height="17" rx="4" fill="#a8754a" />
        <rect x="56" y="112" width="14" height="10" rx="3" fill="#fff" opacity="0.35" />

        {wave ? (
          <g
            className="svg-part origin-bottom animate-wave"
            style={{ animationDelay: `${delay + 400}ms` }}
          >
            <rect
              x="111"
              y="56"
              width="19"
              height="54"
              rx="9.5"
              fill={shirt}
              transform="rotate(14 120 108)"
            />
            <circle cx="133" cy="58" r="10" fill={skin} />
          </g>
        ) : (
          <g>
            <rect
              x="113"
              y="100"
              width="19"
              height="58"
              rx="9.5"
              fill={shirt}
              transform="rotate(-12 123 104)"
            />
            <circle cx="126" cy="158" r="9" fill={skin} />
          </g>
        )}

        {hijab ? (
          <g>
            <circle cx="80" cy="60" r="36" fill={hatColor} />
            <path
              d="M46 74c4 28 18 42 34 42s30-14 34-42l6 30c-8 16-24 26-40 26s-32-10-40-26z"
              fill={hatColor}
            />
            <ellipse cx="80" cy="68" rx="21" ry="24" fill={skin} />
            <path
              d="M58 60c2-14 11-20 22-20s20 6 22 20c-7-8-14-11-22-11s-15 3-22 11z"
              fill={hatColor}
            />
            <path
              d="M58 92q22 18 44 0"
              fill="none"
              stroke="#fff"
              strokeWidth="2.5"
              opacity="0.35"
            />
          </g>
        ) : (
          <g>
            <circle cx="50" cy="66" r="6" fill={skin} />
            <circle cx="110" cy="66" r="6" fill={skin} />
            <circle cx="80" cy="62" r="30" fill={skin} />
            <path d="M51 60c-1-6 1-11 4-14v16z" fill={hair} />
            <path d="M109 60c1-6-1-11-4-14v16z" fill={hair} />
          </g>
        )}

        <g
          className="svg-part origin-center animate-blink"
          style={{ animationDelay: `${delay}ms` }}
        >
          <ellipse cx="70" cy="66" rx="3.4" ry="4.4" fill={DARK} />
          <ellipse cx="90" cy="66" rx="3.4" ry="4.4" fill={DARK} />
        </g>
        <path
          d="M65 57q5-3 9 0M86 57q5-3 9 0"
          fill="none"
          stroke={DARK}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="63" cy="76" r="5" fill="#ff6b5b" opacity="0.28" />
        <circle cx="97" cy="76" r="5" fill="#ff6b5b" opacity="0.28" />
        {mustache && <path d="M70 76q10-6 20 0q-10 3-20 0z" fill={hair} />}
        <path d="M71 80q9 8 18 0" fill="none" stroke={DARK} strokeWidth="3" strokeLinecap="round" />

        {!hijab && <Headwear type={hat} color={hatColor} hair={hair} />}
      </g>
    </svg>
  );
}
