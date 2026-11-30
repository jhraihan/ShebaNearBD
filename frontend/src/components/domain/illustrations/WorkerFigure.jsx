import { useId, useRef } from 'react';
import { cn } from '@/lib/cn';
import {
  Badge,
  Belt,
  Boot,
  Cap,
  Hair,
  Hand,
  Helmet,
  HijabBack,
  HijabBand,
  Limb,
  Tool,
} from './mascotParts';
import { INK, line, shade, thin } from './mascotStyle';
import useMascotMotion from './useMascotMotion';

const TORSO = 'M66 134Q68 124 82 124H118Q132 124 134 134L140 196Q141 208 128 208H72Q59 208 60 196Z';
const MOUTH = 'M-11 0Q0 18 11 0Q0 3-11 0Z';
const ARMS = {
  left: 'M72 140Q58 160 54 182',
  right: 'M128 140Q142 160 146 182',
  wave: 'M128 140Q152 130 160 106',
};
const HEAD = { cx: 100, cy: 80, rx: 45, ry: 42 };
const HIJAB_FACE = { cx: 100, cy: 90, rx: 37, ry: 35 };
const NECK = { transformOrigin: '100px 124px' };

function Eye({ x }) {
  return (
    <g>
      <ellipse cx={x} cy="88" rx="9" ry="10.5" fill="#fff" {...thin} />
      <g className="mascot-pupil">
        <ellipse cx={x} cy="89" rx="5.8" ry="6.8" fill={INK} />
        <circle cx={x + 2} cy="86" r="2.3" fill="#fff" />
        <circle cx={x - 2.2} cy="92.5" r="1.1" fill="#fff" />
      </g>
    </g>
  );
}

function Face({ skin, hair, mustache, mouthClip, phase }) {
  return (
    <g>
      <g className="mascot-brows" fill="none" {...line} strokeWidth="3.4">
        <path d="M73 76q9-6 18 0" />
        <path d="M109 76q9-6 18 0" />
      </g>
      <g className="mascot-eyes">
        <g className="svg-part origin-center animate-blink" style={phase}>
          <Eye x={82} />
          <Eye x={118} />
        </g>
      </g>
      <g className="mascot-closed" fill="none" {...line} strokeWidth="3.4">
        <path d="M74 90q8-8 16 0" />
        <path d="M110 90q8-8 16 0" />
      </g>
      <path
        d="M96.5 98q3.5 3 7 0"
        fill="none"
        stroke={shade(skin, -0.4)}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <ellipse cx="72" cy="104" rx="6.5" ry="4" fill="#ff6b5b" opacity="0.32" />
      <ellipse cx="128" cy="104" rx="6.5" ry="4" fill="#ff6b5b" opacity="0.32" />
      <g transform={`translate(100 ${mustache ? 108 : 105})`}>
        <path d={MOUTH} fill="#6b2737" />
        <ellipse cy="8" rx="6.5" ry="3.8" fill="#ff8b7b" clipPath={`url(#${mouthClip})`} />
        <path d={MOUTH} fill="none" {...thin} />
      </g>
      {mustache && (
        <path
          d="M86 104q7-7 14-2q7-5 14 2q-7 5-14 1q-7 4-14-1z"
          fill={hair}
          {...thin}
          strokeWidth="2"
        />
      )}
    </g>
  );
}

function Head({ skin, shape, clip }) {
  return (
    <g>
      <ellipse {...shape} fill={shade(skin, -0.16)} />
      <ellipse
        cx={shape.cx + 7}
        cy={shape.cy - 5}
        rx={shape.rx - 2}
        ry={shape.ry - 2}
        fill={skin}
        clipPath={`url(#${clip})`}
      />
      <ellipse {...shape} fill="none" {...line} />
    </g>
  );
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
  flip = false,
  delay = 0,
  className,
  title,
}) {
  const ref = useRef(null);
  const hop = useMascotMotion(ref, flip);
  const uid = useId().replace(/[^\w-]/g, '');
  const ids = { head: `${uid}h`, torso: `${uid}t`, mouth: `${uid}m`, sticker: `${uid}s` };
  const hijab = hat === 'hijab';
  const face = hijab ? HIJAB_FACE : HEAD;
  const phase = { animationDelay: `-${delay}ms` };

  return (
    <svg
      ref={ref}
      viewBox="0 0 200 260"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : 'true'}
      onPointerEnter={hop}
      className={cn('mascot overflow-visible', flip && '-scale-x-100', className)}
      style={{ '--glance-delay': `-${delay}ms` }}
    >
      <defs>
        <clipPath id={ids.head}>
          <ellipse {...face} />
        </clipPath>
        <clipPath id={ids.torso}>
          <path d={TORSO} />
        </clipPath>
        <clipPath id={ids.mouth}>
          <path d={MOUTH} />
        </clipPath>
        <filter id={ids.sticker} x="-25%" y="-25%" width="150%" height="150%">
          <feMorphology in="SourceAlpha" operator="dilate" radius="3.5" result="grow" />
          <feFlood floodColor="#fff" />
          <feComposite in2="grow" operator="in" result="edge" />
          <feGaussianBlur in="grow" stdDeviation="4" />
          <feOffset dy="5" result="drop" />
          <feFlood floodColor={INK} floodOpacity="0.16" />
          <feComposite in2="drop" operator="in" result="shadow" />
          <feMerge>
            <feMergeNode in="shadow" />
            <feMergeNode in="edge" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <ellipse
        cx="100"
        cy="249"
        rx="52"
        ry="8"
        fill={INK}
        opacity="0.14"
        className="svg-part origin-center animate-mascot-shadow"
        style={phase}
      />
      <g filter={`url(#${ids.sticker})`}>
        <g className="mascot-hop">
          <g className="animate-mascot-bob" style={phase}>
            <Limb d="M84 198V230" color={pants} width={15} />
            <Limb d="M116 198V230" color={pants} width={15} />
            <Boot x={84} />
            <Boot x={116} />

            <Limb d={ARMS.left} color={shirt} />
            {wave ? (
              <g
                className="animate-wave"
                style={{ transformOrigin: '128px 140px', animationDelay: `${400 - delay}ms` }}
              >
                <Limb d={ARMS.wave} color={shirt} />
                <Hand x={163} y={98} skin={skin} />
              </g>
            ) : (
              <Limb d={ARMS.right} color={shirt} />
            )}

            <path d={TORSO} fill={shirt} />
            <g clipPath={`url(#${ids.torso})`}>
              <rect x="40" y="195" width="120" height="20" fill={pants} />
              <rect x="40" y="184" width="120" height="11" fill="#7a4b2e" {...thin} />
              <path d="M40 118H82Q72 160 78 214H40Z" fill={INK} opacity="0.18" />
            </g>
            <path d={TORSO} fill="none" {...line} />
            <path
              d="M124 134q6 16 8 36"
              fill="none"
              stroke="#fff"
              strokeWidth="4"
              strokeLinecap="round"
              opacity="0.35"
            />
            <rect
              x="74"
              y="140"
              width="4.5"
              height="10"
              rx="2"
              fill="#ff6b5b"
              {...thin}
              strokeWidth="2"
            />
            <rect
              x="69"
              y="146"
              width="18"
              height="16"
              rx="3.5"
              fill={shade(shirt, -0.12)}
              {...thin}
            />
            <Badge />
            <Belt />
            <path d="M88 120L100 138L112 120z" fill={shade(skin, -0.22)} />
            <path d="M84 123L100 139L91 148L79 129z" fill={shade(shirt, 0.3)} {...thin} />
            <path d="M116 123L100 139L109 148L121 129z" fill={shade(shirt, 0.3)} {...thin} />

            <Tool type={tool} accent={toolColor} />
            <Hand x={53} y={190} skin={skin} />
            {!wave && <Hand x={147} y={190} skin={skin} />}

            <g className="mascot-tilt">
              <g className="animate-mascot-nod" style={{ ...NECK, ...phase }}>
                {hijab ? (
                  <HijabBack color={hatColor} />
                ) : (
                  <g>
                    <circle cx="55" cy="90" r="9" fill={skin} {...thin} />
                    <circle cx="145" cy="90" r="9" fill={skin} {...thin} />
                  </g>
                )}
                <Head skin={skin} shape={face} clip={ids.head} />
                {!hijab && hat !== 'none' && (
                  <g clipPath={`url(#${ids.head})`}>
                    <Hair color={hair} />
                  </g>
                )}
                <Face
                  skin={skin}
                  hair={hair}
                  mustache={mustache}
                  mouthClip={ids.mouth}
                  phase={phase}
                />
                <g
                  className="animate-mascot-hat"
                  style={{ ...NECK, animationDelay: `${180 - delay}ms` }}
                >
                  {hijab && <HijabBand color={hatColor} />}
                  {hat === 'helmet' && <Helmet color={hatColor} />}
                  {hat === 'cap' && <Cap color={hatColor} />}
                  {hat === 'none' && <Hair color={hair} full />}
                </g>
              </g>
            </g>
          </g>
        </g>
      </g>
    </svg>
  );
}
