import { ArrowUpRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { CategoryIcon } from '@/components/domain';
import { Reveal, Spinner } from '@/components/ui';
import { useCategories } from '@/hooks/catalog';
import { localName } from '@/lib/format';
import { tiltHandlers } from '@/lib/tilt';

const STAGGER_MS = 60;
const TONES = [
  'from-brand-200 to-brand-100 text-brand-600',
  'from-electric-300 to-electric-300/40 text-ink-900',
  'from-mint-300 to-mint-300/40 text-ink-900',
  'from-accent-300 to-accent-100 text-accent-600',
  'from-lilac-300 to-lilac-300/40 text-lilac-500',
];

export default function CategoryTiles() {
  const { i18n } = useTranslation();
  const { data: categories, isPending } = useCategories();

  if (isPending) return <Spinner className="mx-auto" />;

  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
      {categories?.map((category, index) => (
        <Reveal as="li" key={category.slug} delay={index * STAGGER_MS}>
          <Link
            to={`/workers?category=${category.slug}`}
            {...tiltHandlers()}
            className="glass tilt group relative flex h-full min-h-36 flex-col justify-between gap-6 overflow-hidden rounded-[1.75rem] p-5 hover:shadow-xl hover:shadow-brand-500/20"
          >
            <span
              aria-hidden="true"
              className="absolute -top-12 -right-12 size-32 rounded-full bg-linear-to-br from-brand-300/50 to-accent-300/40 opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100"
            />
            <span
              className={`relative flex size-12 items-center justify-center rounded-2xl bg-linear-to-br shadow-md transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6 ${TONES[index % TONES.length]}`}
            >
              <CategoryIcon name={category.icon} className="size-6" />
            </span>
            <span className="relative flex items-end justify-between gap-2">
              <span className="font-display leading-snug font-semibold text-ink-900">
                {localName(category, i18n.language)}
              </span>
              <ArrowUpRight
                className="size-5 shrink-0 text-gray-400 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand-600"
                aria-hidden="true"
              />
            </span>
          </Link>
        </Reveal>
      ))}
    </ul>
  );
}
