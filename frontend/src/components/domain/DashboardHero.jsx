import { cn } from '@/lib/cn';
import WorkerFigure from './illustrations/WorkerFigure';

const FIGURES = {
  customer: {
    hat: 'hijab',
    hatColor: '#ff8b7b',
    shirt: '#7b61ff',
    skin: '#d9a07a',
    tool: 'spray',
    toolColor: '#45d3a2',
  },
  worker: { hat: 'helmet', hatColor: '#ffc23d', shirt: '#2b7bf6', tool: 'drill', mustache: true },
  admin: { hat: 'cap', hatColor: '#1fb989', shirt: '#1fb989', skin: '#b97a50', tool: 'wrench' },
};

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

export default function DashboardHero({
  title,
  subtitle,
  figure = 'worker',
  actions,
  stats,
  className,
}) {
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
      <div className="flex items-end gap-4">
        <div className="min-w-0 flex-1 space-y-4">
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
        <div className="w-20 shrink-0 animate-pop-in self-start sm:w-32 sm:self-end md:w-40">
          <WorkerFigure {...FIGURES[figure]} wave className="w-full" />
        </div>
      </div>
      {stats && (
        <div className="mt-6 grid animate-fade-up grid-cols-2 gap-3 [animation-delay:240ms] lg:grid-cols-4">
          {stats}
        </div>
      )}
    </section>
  );
}
