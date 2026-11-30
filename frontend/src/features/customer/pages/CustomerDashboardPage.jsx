import { CalendarCheck, ClipboardList, Heart, PlusCircle, Search, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { DashboardHero, HeroStat, PushPrompt } from '@/components/domain';
import { Button, Card, CountUp, EmptyState, ErrorState, LoadingState } from '@/components/ui';
import { useAuth } from '@/hooks/auth';
import { useBookings, useServiceRequests } from '@/hooks/bookings';
import { useFavourites } from '@/hooks/favourites';
import { localName } from '@/lib/format';
import { tiltHandlers } from '@/lib/tilt';
import SavedWorkersCard from '../components/SavedWorkersCard';
import { BookingRow } from './MyBookingsPage';

const QUICK = [
  {
    to: '/customer/requests/new',
    key: 'newRequest',
    icon: PlusCircle,
    tone: 'from-brand-400 to-lilac-500 text-white',
  },
  {
    to: '/workers',
    key: 'findWorkers',
    icon: Search,
    tone: 'from-electric-300 to-electric-500 text-ink-900',
  },
  {
    to: '/customer/bookings',
    key: 'bookings',
    icon: CalendarCheck,
    tone: 'from-mint-300 to-mint-500 text-ink-900',
  },
  {
    to: '/customer/favourites',
    key: 'favourites',
    icon: Heart,
    tone: 'from-accent-300 to-accent-500 text-white',
  },
];

export default function CustomerDashboardPage() {
  const { t, i18n } = useTranslation('customer');
  const { user } = useAuth();
  const bookings = useBookings({ scope: 'active' });
  const requests = useServiceRequests();
  const favourites = useFavourites();
  const openRequests = requests.data?.results.filter(
    (request) => request.status === 'OPEN' && !request.active_booking,
  );
  const firstName = user.full_name.split(' ')[0];

  return (
    <div className="space-y-6">
      <DashboardHero
        figure="customer"
        title={t('dashboard.greeting', { name: firstName })}
        subtitle={t('dashboard.subtitle')}
        actions={
          <Button as={Link} to="/customer/requests/new" size="lg" icon={PlusCircle}>
            {t('dashboard.newRequest')}
          </Button>
        }
        stats={
          <>
            <HeroStat icon={CalendarCheck} label={t('dashboard.stats.active')}>
              <CountUp value={bookings.data?.count ?? 0} />
            </HeroStat>
            <HeroStat
              icon={ClipboardList}
              label={t('dashboard.stats.open')}
              tone="bg-electric-300/80 text-ink-900"
            >
              <CountUp value={openRequests?.length ?? 0} />
            </HeroStat>
            <HeroStat
              icon={Heart}
              label={t('dashboard.stats.saved')}
              tone="bg-accent-300/80 text-ink-900"
            >
              <CountUp value={favourites.data?.count ?? 0} />
            </HeroStat>
          </>
        }
      />

      <PushPrompt />

      <nav aria-label={t('dashboard.quick')} className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {QUICK.map(({ to, key, icon: Icon, tone }, index) => (
          <Link
            key={to}
            to={to}
            {...tiltHandlers()}
            style={{ animationDelay: `${index * 70}ms` }}
            className="glass tilt group flex animate-fade-up flex-col gap-4 rounded-[1.75rem] p-4 hover:shadow-xl hover:shadow-brand-500/20"
          >
            <span
              className={`flex size-12 items-center justify-center rounded-2xl bg-linear-to-br shadow-lg transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6 ${tone}`}
            >
              <Icon className="size-6" aria-hidden="true" />
            </span>
            <span className="font-display text-lg leading-tight font-bold text-ink-900">
              {t(`common:nav.${key}`)}
            </span>
          </Link>
        ))}
      </nav>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-ink-900">{t('dashboard.activeBookings')}</h2>
            <Link
              to="/customer/bookings"
              className="text-sm font-semibold text-brand-600 hover:underline"
            >
              {t('dashboard.viewAll')}
            </Link>
          </div>
          {bookings.isPending && <LoadingState className="py-6" />}
          {bookings.isError && <ErrorState onRetry={bookings.refetch} className="py-6" />}
          {bookings.data?.results.length === 0 && (
            <EmptyState icon={CalendarCheck} title={t('dashboard.noActive')} className="py-6" />
          )}
          <div className="space-y-3">
            {bookings.data?.results.map((booking) => (
              <BookingRow key={booking.id} booking={booking} />
            ))}
          </div>
        </Card>

        <Card className="space-y-3">
          <h2 className="text-xl font-bold text-ink-900">{t('dashboard.openRequests')}</h2>
          {requests.isPending && <LoadingState className="py-6" />}
          {requests.isError && <ErrorState onRetry={requests.refetch} className="py-6" />}
          {openRequests?.length === 0 && (
            <EmptyState icon={ClipboardList} title={t('dashboard.noRequests')} className="py-6" />
          )}
          <ul className="space-y-3">
            {openRequests?.map((request) => (
              <li
                key={request.id}
                className="glass-strong flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-ink-900">
                    {localName(request.category_detail, i18n.language)}
                  </p>
                  <p className="truncate text-sm text-ink-700/75">{request.description}</p>
                </div>
                <Button
                  as={Link}
                  to={`/customer/requests/${request.id}/matches`}
                  variant="outline"
                  icon={Users}
                >
                  {t('dashboard.seeMatches')}
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <SavedWorkersCard />
    </div>
  );
}
