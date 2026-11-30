import { CalendarPlus, Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import { formatTaka } from '@/lib/format';
import TrustScorePill from './TrustScorePill';

export default function AssistantWorkerCard({ worker, canBook, onNavigate }) {
  const { t, i18n } = useTranslation();
  const bookable = canBook && worker.availability_status !== 'OFFLINE';

  return (
    <li className="flex flex-wrap items-center gap-3 rounded-2xl border border-gray-200 bg-white p-3">
      <Avatar src={worker.photo} name={worker.display_name} size="md" />
      <div className="min-w-0 flex-1 basis-32">
        <Link
          to={`/workers/${worker.id}`}
          onClick={onNavigate}
          className="block truncate font-semibold text-gray-900 hover:underline"
        >
          {worker.display_name}
        </Link>
        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-gray-600">
          <TrustScorePill score={worker.trust_score} isNew={worker.is_new} />
          {worker.review_count > 0 && (
            <span className="inline-flex items-center gap-0.5">
              <Star className="size-4 fill-amber-400 text-amber-400" aria-hidden="true" />
              {Number(worker.avg_rating).toFixed(1)}
            </span>
          )}
          {worker.visit_charge !== null && worker.visit_charge !== undefined && (
            <span>
              {worker.visit_charge === 0
                ? t('worker.freeVisit')
                : t('worker.visitCharge', {
                    amount: formatTaka(worker.visit_charge, i18n.language),
                  })}
            </span>
          )}
        </div>
      </div>
      {bookable && (
        <Button
          as={Link}
          to={`/customer/requests/new?worker=${worker.id}`}
          onClick={onNavigate}
          size="sm"
          icon={CalendarPlus}
          className="ml-auto"
        >
          {t('assistant.book')}
        </Button>
      )}
    </li>
  );
}
