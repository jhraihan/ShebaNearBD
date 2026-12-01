import { CalendarCheck, ChevronRight, Heart, Settings, UserCog } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { getErrorMessage } from '@/api/errors';
import { Button, Card, ErrorState, LoadingState, PageHeader } from '@/components/ui';
import { useCustomerProfile } from '@/hooks/customers';
import { formatDate } from '@/lib/format';
import AreaSetting from '../components/AreaSetting';
import ProfilePhoto from '../components/ProfilePhoto';
import ProfileStats from '../components/ProfileStats';

const LINKS = [
  { to: '/customer/bookings', icon: CalendarCheck, key: 'bookings' },
  { to: '/customer/favourites', icon: Heart, key: 'saved' },
  { to: '/account', icon: Settings, key: 'settings' },
];

export default function CustomerProfilePage() {
  const { t, i18n } = useTranslation('customer');
  const { data: profile, isPending, isError, error, refetch } = useCustomerProfile();

  if (isPending) return <LoadingState />;
  if (isError) return <ErrorState message={getErrorMessage(error, t)} onRetry={refetch} />;

  return (
    <div className="space-y-5">
      <PageHeader title={t('profile.title')} />

      <Card className="flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left">
        <ProfilePhoto profile={profile} />
        <div className="min-w-0 flex-1 space-y-1">
          <h2 className="text-2xl font-bold text-gray-900">{profile.full_name}</h2>
          <p className="text-gray-700">{profile.phone}</p>
          {profile.email && <p className="text-gray-600">{profile.email}</p>}
          <p className="text-sm text-gray-500">
            {t('profile.memberSince', { date: formatDate(profile.member_since, i18n.language) })}
          </p>
        </div>
        <Button as={Link} to="/account" variant="outline" icon={UserCog}>
          {t('profile.edit')}
        </Button>
      </Card>

      <ProfileStats stats={profile.stats} />

      <AreaSetting key={profile.default_area ?? 'none'} profile={profile} />

      <nav
        aria-label={t('profile.title')}
        className="glass divide-y divide-gray-100 overflow-hidden rounded-[1.75rem]"
      >
        {LINKS.map(({ to, icon: Icon, key }) => (
          <Link
            key={key}
            to={to}
            className="flex items-center gap-3 px-5 py-4 font-medium text-gray-800 transition hover:bg-white/70"
          >
            <Icon className="size-5 text-brand-600" aria-hidden="true" />
            <span className="flex-1">{t(`profile.links.${key}`)}</span>
            <ChevronRight className="size-5 text-gray-400" aria-hidden="true" />
          </Link>
        ))}
      </nav>
    </div>
  );
}
