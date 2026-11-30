import { Sparkles, Zap } from 'lucide-react';
import { useRef } from 'react';
import { cn } from '@/lib/cn';
import WorkerFigure from './WorkerFigure';

const ICONS = [
  { icon: Zap, position: 'left-[12%] top-[6%]', tone: 'bg-electric-300 text-ink-900', depth: 22 },
  {
    icon: Sparkles,
    position: 'left-[0%] top-[56%]',
    tone: 'bg-accent-300 text-ink-900',
    depth: 26,
  },
];

const CREW = [
  {
    key: 'electrician',
    width: 'w-[33%]',
    depth: -8,
    delay: 150,
    figure: { hat: 'helmet', hatColor: '#ffc23d', shirt: '#2b7bf6', tool: 'drill', mustache: true },
  },
  {
    key: 'cleaner',
    width: 'z-10 -mx-[3%] w-[38%]',
    depth: -14,
    delay: 300,
    figure: {
      hat: 'hijab',
      hatColor: '#ff8b7b',
      shirt: '#7b61ff',
      pants: '#2b3467',
      skin: '#d9a07a',
      tool: 'spray',
      toolColor: '#45d3a2',
      wave: true,
    },
  },
  {
    key: 'plumber',
    width: 'w-[33%]',
    depth: -8,
    delay: 450,
    figure: { hat: 'cap', hatColor: '#1fb989', shirt: '#1fb989', skin: '#b97a50', tool: 'wrench' },
    mirrored: true,
  },
];

export function FloatingChip({ className, depth = 14, delay = 0, children }) {
  return (
    <div className={cn('parallax absolute z-20', className)} style={{ '--depth': depth }}>
      <div
        className="glass-strong flex animate-float items-center gap-2 rounded-2xl px-3.5 py-2 text-sm font-bold text-ink-800 shadow-xl shadow-brand-500/15"
        style={{ animationDelay: `${delay}ms` }}
      >
        {children}
      </div>
    </div>
  );
}

export function SpeechBubble({ className, children }) {
  return (
    <div className={cn('parallax absolute z-20', className)} style={{ '--depth': 18 }}>
      <p className="relative animate-pop-in rounded-3xl rounded-bl-md bg-white px-4 py-2.5 font-display text-base leading-tight font-bold text-ink-900 shadow-xl ring-2 shadow-brand-500/15 ring-ink-900 [animation-delay:1.1s]">
        {children}
        <span
          aria-hidden="true"
          className="absolute -bottom-2 left-3 size-4 rotate-45 rounded-sm bg-white ring-2 ring-ink-900 [clip-path:polygon(100%_0,100%_100%,0_100%)]"
        />
      </p>
    </div>
  );
}

export default function WorkerCrew({ className, children }) {
  const ref = useRef(null);

  const follow = (event) => {
    const box = ref.current.getBoundingClientRect();
    ref.current.style.setProperty(
      '--px',
      ((event.clientX - box.left) / box.width - 0.5).toFixed(3),
    );
    ref.current.style.setProperty(
      '--py',
      ((event.clientY - box.top) / box.height - 0.5).toFixed(3),
    );
  };
  const reset = () => {
    ref.current.style.setProperty('--px', 0);
    ref.current.style.setProperty('--py', 0);
  };

  return (
    <div
      ref={ref}
      onPointerMove={follow}
      onPointerLeave={reset}
      className={cn('relative isolate mx-auto aspect-[5/4] w-full max-w-xl select-none', className)}
    >
      <div
        aria-hidden="true"
        className="parallax absolute inset-x-[10%] top-[6%] bottom-[10%] -z-10 rounded-full bg-linear-to-br from-brand-200 via-lilac-300/70 to-accent-300/70 blur-[2px]"
        style={{ '--depth': 6 }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-[16%] top-[12%] bottom-[16%] -z-10 animate-spin-slow rounded-full border-2 border-dashed border-white/80"
      />
      {ICONS.map(({ icon: Icon, position, tone, depth }, index) => (
        <div
          key={position}
          aria-hidden="true"
          className={cn('parallax absolute z-10', position)}
          style={{ '--depth': depth }}
        >
          <span
            className={cn(
              'flex size-11 animate-float items-center justify-center rounded-2xl shadow-lg shadow-ink-900/10 ring-4 ring-white/70',
              tone,
            )}
            style={{ animationDelay: `${index * -1700}ms` }}
          >
            <Icon className="size-5" />
          </span>
        </div>
      ))}

      <div className="absolute inset-x-0 bottom-[4%] flex items-end justify-center">
        {CREW.map(({ key, width, depth, delay, figure, mirrored }) => (
          <div key={key} className={cn('parallax', width)} style={{ '--depth': depth }}>
            <div className="animate-pop-in" style={{ animationDelay: `${delay}ms` }}>
              <WorkerFigure {...figure} flip={mirrored} delay={delay * 4} className="w-full" />
            </div>
          </div>
        ))}
      </div>
      {children}
    </div>
  );
}
