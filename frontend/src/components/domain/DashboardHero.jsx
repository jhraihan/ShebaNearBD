import { cn } from '@/lib/cn';
import Mascot from './illustrations/Mascot';

export function HeroStat({ icon: Icon, label, children, tone = 'bg-brand-200 text-brand-700' }) {
  return (
    <div className="glass-strong flex min-w-0 items-center gap-3 rounded-2xl px-3.5 py-3">
      {Icon && (
        <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-xl', tone)}>
          <Icon className="size-5" aria-hidden="true" />
        </span>
      )}
      <div className="min-w-0">
        <p className="font-display text-2xl leading-none font-bold text-ink-900">{children}</p>
        <p className="mt-1 text-sm leading-tight text-ink-700/75">{label}</p>
      </div>
    </div>
  );
}

export default function DashboardHero({ title, subtitle, actions, stats, className }) {
  return (
    <section
      className={cn('glass relative isolate overflow-hidden rounded-[2rem] p-5 sm:p-8', className)}
    >
      <div
        aria-hidden="true"
        className="absolute -top-24 -left-20 -z-10 size-80 animate-blob rounded-full bg-brand-300/50 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="absolute -right-10 -bottom-28 -z-10 size-80 animate-blob rounded-full bg-electric-300/55 blur-3xl [animation-delay:-8s]"
      />
      <div
        aria-hidden="true"
        className="absolute top-6 right-1/3 -z-10 size-40 animate-blob rounded-full bg-accent-300/45 blur-3xl [animation-delay:-14s]"
      />
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-6 md:gap-x-10">
        <div className="col-start-1 row-start-1 min-w-0 space-y-4 self-center">
          <div className="space-y-1.5">
            <h1 className="animate-fade-up text-3xl font-extrabold text-ink-900 sm:text-4xl">
              {title}
            </h1>
            {subtitle && (
              <p className="animate-fade-up text-ink-700/80 [animation-delay:80ms] sm:text-lg">
                {subtitle}
              </p>
            )}
          </div>
          {actions && (
            <div className="flex animate-fade-up flex-wrap gap-3 [animation-delay:160ms]">
              {actions}
            </div>
          )}
        </div>
        <div
          className={cn(
            'relative col-start-2 row-start-1 w-24 self-start sm:w-32 md:row-span-2 md:self-end',
            stats ? 'md:w-52 lg:w-60' : 'md:w-36 lg:w-40',
          )}
        >
          <div
            aria-hidden="true"
            className="absolute inset-x-[2%] bottom-[3%] -z-10 aspect-square rounded-full bg-linear-to-br from-white via-brand-200/80 to-lilac-300/70 shadow-inner ring-4 ring-white/70"
          />
          <Mascot className="w-full" />
        </div>
        {stats && (
          <div className="col-span-2 row-start-2 grid animate-fade-up grid-cols-2 gap-3 [animation-delay:240ms] md:col-span-1 lg:auto-cols-fr lg:grid-flow-col">
            {stats}
          </div>
        )}
      </div>
    </section>
  );
}
