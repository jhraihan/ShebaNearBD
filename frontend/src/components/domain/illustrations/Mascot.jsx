import { useId } from 'react';
import { cn } from '@/lib/cn';
import { Belt, Boot, Hand, Helmet, Limb, PassportCard, Sideburns, Wrench } from './mascotParts';
import { INK, line, shade, thin } from './mascotStyle';

const SKIN = '#c98b5e';
const HAIR = '#2b2240';
const SHIRT = '#2b7bf6';
const PANTS = '#1e2a5e';
const TORSO = 'M66 134Q68 124 82 124H118Q132 124 134 134L140 196Q141 208 128 208H72Q59 208 60 196Z';
const MOUTH = 'M-11 0Q0 18 11 0Q0 3-11 0Z';
const HEAD = { cx: 100, cy: 80, rx: 45, ry: 42 };

function Eye({ x }) {
  return (
    <g>
      <ellipse cx={x} cy="88" rx="9" ry="10.5" fill="#fff" {...thin} />
      <ellipse cx={x + 1} cy="90" rx="5.8" ry="6.8" fill={INK} />
      <circle cx={x + 3} cy="87" r="2.3" fill="#fff" />
      <circle cx={x - 1.2} cy="93.5" r="1.1" fill="#fff" />
    </g>
  );
}

function Face({ mouthClip }) {
  return (
    <g>
      <g fill="none" {...line} strokeWidth="3.4">
        <path d="M73 76q9-6 18 0" />
        <path d="M109 76q9-6 18 0" />
      </g>
      <Eye x={82} />
      <Eye x={118} />
      <ellipse cx="72" cy="104" rx="6.5" ry="4" fill="#ff6b5b" opacity="0.32" />
      <ellipse cx="128" cy="104" rx="6.5" ry="4" fill="#ff6b5b" opacity="0.32" />
      <g transform="translate(100 108)">
        <path d={MOUTH} fill="#6b2737" />
        <ellipse cy="8" rx="6.5" ry="3.8" fill="#ff8b7b" clipPath={`url(#${mouthClip})`} />
        <path d={MOUTH} fill="none" {...thin} />
      </g>
      <path
        d="M86 104q7-7 14-2q7-5 14 2q-7 5-14 1q-7 4-14-1z"
        fill={HAIR}
        {...thin}
        strokeWidth="2"
      />
    </g>
  );
}

export default function Mascot({ className, title }) {
  const uid = useId().replace(/[^\w-]/g, '');
  const ids = { head: `${uid}h`, torso: `${uid}t`, mouth: `${uid}m`, sticker: `${uid}s` };

  return (
    <svg
      viewBox="0 0 214 260"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : 'true'}
      className={cn('overflow-visible', className)}
    >
      <defs>
        <clipPath id={ids.head}>
          <ellipse {...HEAD} />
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

      <ellipse cx="100" cy="249" rx="52" ry="8" fill={INK} opacity="0.14" />
      <g filter={`url(#${ids.sticker})`}>
        <Limb d="M84 198V230" color={PANTS} width={15} />
        <Limb d="M116 198V230" color={PANTS} width={15} />
        <Boot x={84} />
        <Boot x={116} />

        <Limb d="M72 140Q58 160 54 182" color={SHIRT} />
        <Limb d="M128 140Q152 142 166 122" color={SHIRT} />

        <path d={TORSO} fill={SHIRT} />
        <g clipPath={`url(#${ids.torso})`}>
          <rect x="40" y="195" width="120" height="20" fill={PANTS} />
          <rect x="40" y="184" width="120" height="11" fill="#7a4b2e" {...thin} />
          <path d="M40 118H82Q72 160 78 214H40Z" fill={INK} opacity="0.18" />
        </g>
        <path d={TORSO} fill="none" {...line} />
        <rect x="69" y="146" width="18" height="16" rx="3.5" fill={shade(SHIRT, -0.12)} {...thin} />
        <Belt />
        <path d="M88 120L100 138L112 120z" fill={shade(SKIN, -0.22)} />
        <path d="M84 123L100 139L91 148L79 129z" fill={shade(SHIRT, 0.3)} {...thin} />
        <path d="M116 123L100 139L109 148L121 129z" fill={shade(SHIRT, 0.3)} {...thin} />

        <Wrench />
        <Hand x={53} y={190} skin={SKIN} />

        <circle cx="55" cy="90" r="9" fill={SKIN} {...thin} />
        <circle cx="145" cy="90" r="9" fill={SKIN} {...thin} />
        <ellipse {...HEAD} fill={shade(SKIN, -0.16)} />
        <ellipse
          cx={HEAD.cx + 7}
          cy={HEAD.cy - 5}
          rx={HEAD.rx - 2}
          ry={HEAD.ry - 2}
          fill={SKIN}
          clipPath={`url(#${ids.head})`}
        />
        <g clipPath={`url(#${ids.head})`}>
          <Sideburns color={HAIR} />
        </g>
        <ellipse {...HEAD} fill="none" {...line} />
        <Face mouthClip={ids.mouth} />
        <Helmet color="#ffc23d" />

        <PassportCard skin={SKIN} />
        <Hand x={170} y={117} skin={SKIN} />
      </g>
    </svg>
  );
}
