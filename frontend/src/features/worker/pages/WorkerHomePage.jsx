import { BellRing, BriefcaseBusiness, CalendarCheck, ShieldCheck, Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router';
import { getErrorMessage } from '@/api/errors';
import { DashboardHero, HeroStat, PushPrompt } from '@/components/domain';
import { Card, CountUp, EmptyState, ErrorState, LoadingState, useToast } from '@/components/ui';
import { useScreenVoice } from '@/hooks/assistance';
import { useUpdateMyWorkerProfile, useWorkerDashboard } from '@/hooks/workers';
import AvailabilityToggle from '../components/AvailabilityToggle';
import CompletenessBar from '../components/CompletenessBar';
import JobCard from '../components/JobCard';
import TrustScoreCard from '../components/TrustScoreCard';

export default function WorkerHomePage() {
  const { t } = useTranslation('worker');
  const toast = useToast();
  const { data, isPending, isError, error, refetch } = useWorkerDashboard();
  const update = useUpdateMyWorkerProfile();
  useScreenVoice(
    data && t('voice.home', { count: data.pending_requests.length, jobs: data.today_jobs.length }),
  );

  if (isPending) return <LoadingState />;
  if (isError) return <ErrorState message={getErrorMessage(error, t)} onRetry={refetch} />;

  const { profile, pending_requests: requests, today_jobs: jobs } = data;
  if (!profile.is_setup_complete) return <Navigate to="/worker/setup" replace />;

  const changeAvailability = (availability_status) =>
    update.mutate(
      { availability_status },
      {
        onSuccess: () => toast.success(t('availability.saved')),
        onError: (mutationError) => toast.error(getErrorMessage(mutationError, t)),
      },
    );

  return (
    <div className="space-y-4">
      <DashboardHero
        figure="worker"
        title={t('home.greeting', { name: profile.display_name })}
        stats={
          <>
            <HeroStat
              icon={BellRing}
              label={t('home.newRequests')}
              tone="bg-mint-300/80 text-ink-900"
            >
              <CountUp value={requests.length} />
            </HeroStat>
            <HeroStat icon={ShieldCheck} label={t('trustCard.title')}>
              {profile.is_new ? '—' : <CountUp value={profile.trust_score} />}
            </HeroStat>
            <HeroStat
              icon={BriefcaseBusiness}
              label={t('trustCard.verifiedJobs')}
              tone="bg-electric-300/80 text-ink-900"
            >
              <CountUp value={profile.verified_jobs_count} />
            </HeroStat>
            <HeroStat
              icon={Star}
              label={t('trustCard.rating')}
              tone="bg-accent-300/80 text-ink-900"
            >
              {profile.review_count ? (
                <CountUp value={profile.avg_rating} options={{ maximumFractionDigits: 1 }} />
              ) : (
                '—'
              )}
            </HeroStat>
          </>
        }
      />

      <PushPrompt size="xl" />

      <AvailabilityToggle
        status={
          update.isPending ? update.variables?.availability_status : profile.availability_status
        }
        onChange={changeAvailability}
        disabled={update.isPending}
      />

      <CompletenessBar completeness={profile.completeness} />

      <Card className="space-y-2">
        <h2 className="text-2xl font-bold text-ink-900">{t('home.newRequests')}</h2>
        {requests.length === 0 && (
          <EmptyState icon={BellRing} title={t('home.noRequests')} className="py-6" />
        )}
        {requests.map((booking) => (
          <JobCard key={booking.id} booking={booking} />
        ))}
      </Card>

      <Card className="space-y-2">
        <h2 className="text-2xl font-bold text-ink-900">{t('home.todayJobs')}</h2>
        {jobs.length === 0 && (
          <EmptyState icon={CalendarCheck} title={t('home.noJobs')} className="py-6" />
        )}
        {jobs.map((booking) => (
          <JobCard key={booking.id} booking={booking} />
        ))}
      </Card>

      <TrustScoreCard profile={profile} />
    </div>
  );
}
