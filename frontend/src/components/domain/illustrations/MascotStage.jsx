import { cn } from '@/lib/cn';
import Mascot from './Mascot';

export function StageChip({ className, children }) {
  return (
    <div
      className={cn(
        'glass-strong absolute z-20 flex items-center gap-2 rounded-2xl px-3.5 py-2 text-sm font-bold text-ink-800 shadow-xl shadow-brand-500/15',
        className,
      )}
    >
      {children}
    </div>
  );
}

export function SpeechBubble({ className, children }) {
  return (
    <p
      className={cn(
        'absolute z-20 max-w-[48%] rounded-3xl rounded-br-md bg-white px-4 py-2.5 font-display text-base leading-tight font-bold text-ink-900 shadow-xl ring-2 shadow-brand-500/15 ring-ink-900',
        className,
      )}
    >
      {children}
      <span
        aria-hidden="true"
        className="absolute right-4 -bottom-2 size-4 rotate-45 rounded-sm bg-white ring-2 ring-ink-900 [clip-path:polygon(100%_0,100%_100%,0_100%)]"
      />
    </p>
  );
}

export default function MascotStage({ className, children }) {
  return (
    <div
      className={cn('relative isolate mx-auto aspect-[5/4] w-full max-w-xl select-none', className)}
    >
      <div
        aria-hidden="true"
        className="absolute inset-x-[16%] top-[8%] bottom-[4%] -z-10 rounded-full bg-linear-to-br from-brand-200 via-lilac-300/70 to-electric-300/70"
      />
      <Mascot className="absolute bottom-[2%] left-1/2 w-[56%] -translate-x-[46%]" />
      {children}
    </div>
  );
}
