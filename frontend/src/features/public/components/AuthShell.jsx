import { BadgeCheck, ShieldCheck, Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { WorkerCrew, WorkerFigure } from '@/components/domain';

const POINTS = [
  { key: 'verified', icon: BadgeCheck, tone: 'bg-mint-300/70 text-ink-900' },
  { key: 'reviews', icon: Star, tone: 'bg-electric-300/80 text-ink-900' },
  { key: 'safe', icon: ShieldCheck, tone: 'bg-brand-200 text-brand-700' },
];

export default function AuthShell({ children }) {
  const { t } = useTranslation('public');

  return (
    <div className="mx-auto grid max-w-6xl items-center gap-6 px-4 py-8 lg:grid-cols-2 lg:gap-10 lg:py-12">
      <aside className="glass relative isolate hidden overflow-hidden rounded-[2rem] p-8 lg:block">
        <div
          aria-hidden="true"
          className="absolute -top-20 -left-20 -z-10 size-72 animate-blob rounded-full bg-brand-300/50 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="absolute -right-16 -bottom-20 -z-10 size-72 animate-blob rounded-full bg-electric-300/50 blur-3xl [animation-delay:-10s]"
        />
        <h2 className="text-3xl font-extrabold text-ink-900">{t('auth.panelTitle')}</h2>
        <p className="mt-2 max-w-md text-ink-700/80">{t('auth.panelText')}</p>
        <WorkerCrew className="my-4 max-w-md" />
        <ul className="space-y-3">
          {POINTS.map(({ key, icon: Icon, tone }) => (
            <li key={key} className="flex items-center gap-3 font-semibold text-ink-800">
              <span className={`flex size-9 items-center justify-center rounded-xl ${tone}`}>
                <Icon className="size-5" aria-hidden="true" />
              </span>
              {t(`auth.points.${key}`)}
            </li>
          ))}
        </ul>
      </aside>
      <div className="mx-auto w-full max-w-md animate-fade-up">
        <WorkerFigure
          hat="helmet"
          shirt="#2b7bf6"
          tool="wrench"
          wave
          className="mx-auto -mb-6 h-36 lg:hidden"
        />
        {children}
      </div>
    </div>
  );
}
