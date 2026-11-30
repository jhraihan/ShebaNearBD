import { BadgeCheck, BriefcaseBusiness, ShieldCheck, Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { FloatingChip, SpeechBubble, WorkerCrew } from '@/components/domain';
import { formatNumber } from '@/lib/format';
import HeroSearch from './HeroSearch';

const HIGHLIGHTS = [
  { key: 'identity', icon: BadgeCheck, tone: 'bg-mint-300/60 text-mint-500' },
  { key: 'jobs', icon: BriefcaseBusiness, tone: 'bg-electric-300/60 text-electric-500' },
  { key: 'score', icon: ShieldCheck, tone: 'bg-brand-200/70 text-brand-600' },
];

export default function HeroSection() {
  const { t, i18n } = useTranslation('public');
  const number = (value, options) => formatNumber(value, i18n.language, options);

  return (
    <section className="relative isolate -mt-[4.5rem] overflow-hidden pt-28 pb-16 sm:pt-36 sm:pb-24">
      <div aria-hidden="true" className="grid-lines absolute inset-0 -z-10" />
      <div
        aria-hidden="true"
        className="absolute -top-24 -left-24 -z-10 size-96 animate-blob rounded-full bg-brand-300/40 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="absolute top-10 -right-20 -z-10 size-96 animate-blob rounded-full bg-electric-300/45 blur-3xl [animation-delay:-8s]"
      />
      <div
        aria-hidden="true"
        className="absolute bottom-0 left-1/3 -z-10 size-80 animate-blob rounded-full bg-accent-300/40 blur-3xl [animation-delay:-14s]"
      />

      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="space-y-7">
          <p className="glass inline-flex animate-fade-up items-center gap-2 rounded-full px-4 py-1.5 text-sm font-bold text-brand-700">
            <span className="size-2 animate-pulse-soft rounded-full bg-accent-500" />
            {t('landing.eyebrow')}
          </p>
          <h1 className="animate-fade-up text-4xl font-extrabold text-ink-900 [animation-delay:80ms] sm:text-6xl">
            {t('landing.titleLead')} {t('landing.titleAccent')}
          </h1>
          <p className="max-w-xl animate-fade-up text-lg text-ink-700/80 [animation-delay:160ms] sm:text-xl">
            {t('landing.subtitle')}
          </p>
          <div className="animate-fade-up [animation-delay:240ms]">
            <HeroSearch />
          </div>
          <ul className="flex animate-fade-up flex-wrap gap-x-5 gap-y-3 [animation-delay:320ms]">
            {HIGHLIGHTS.map(({ key, icon: Icon, tone }) => (
              <li
                key={key}
                className="inline-flex items-center gap-2 text-sm font-semibold text-ink-700"
              >
                <span className={`flex size-7 items-center justify-center rounded-lg ${tone}`}>
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                {t(`landing.highlights.${key}`)}
              </li>
            ))}
          </ul>
        </div>

        <WorkerCrew className="animate-fade-up [animation-delay:200ms]">
          <SpeechBubble className="top-[17%] left-[36%]">{t('landing.greeting')}</SpeechBubble>
          <FloatingChip
            className="bottom-[-6%] left-0 sm:top-[33%] sm:bottom-auto sm:left-[-2%]"
            depth={30}
            delay={0}
          >
            <BadgeCheck className="size-5 text-mint-500" aria-hidden="true" />
            {t('landing.passport.idVerified')}
          </FloatingChip>
          <FloatingChip className="top-[2%] right-[14%]" depth={36} delay={-2500}>
            <Star className="size-5 fill-electric-400 text-electric-400" aria-hidden="true" />
            {number(4.8, { maximumFractionDigits: 1 })} {t('landing.passport.rating')}
          </FloatingChip>
          <FloatingChip
            className="right-0 bottom-[-6%] sm:top-[27%] sm:right-[-3%] sm:bottom-auto"
            depth={24}
            delay={-4200}
          >
            <ShieldCheck className="size-5 text-brand-500" aria-hidden="true" />
            {t('landing.passport.trust')} {number(92)}
          </FloatingChip>
        </WorkerCrew>
      </div>
    </section>
  );
}
