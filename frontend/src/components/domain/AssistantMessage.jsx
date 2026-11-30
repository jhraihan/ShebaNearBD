import { Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { getErrorMessage } from '@/api/errors';
import { messageText } from '@/hooks/assistant';
import { cn } from '@/lib/cn';
import AssistantWorkerCard from './AssistantWorkerCard';
import ReadAloudButton from './ReadAloudButton';

function Thinking() {
  const { t } = useTranslation();
  return (
    <span className="inline-flex items-center gap-1" aria-label={t('assistant.thinking')}>
      {[0, 1, 2].map((dot) => (
        <span
          key={dot}
          className="size-2 animate-pulse-soft rounded-full bg-brand-500"
          style={{ animationDelay: `${dot * 150}ms` }}
        />
      ))}
    </span>
  );
}

export default function AssistantMessage({ message, canBook, readAloud, onNavigate }) {
  const { t } = useTranslation();

  if (message.role === 'user') {
    return (
      <li className="ml-auto max-w-[85%] rounded-3xl rounded-br-lg bg-brand-600 px-4 py-2.5 whitespace-pre-line text-white">
        {message.text}
      </li>
    );
  }

  const text = messageText(message);
  const problem = message.error
    ? getErrorMessage(message.error, t)
    : message.errorCode &&
      t(`assistant.errors.${message.errorCode}`, t('assistant.errors.generic'));

  return (
    <li className="flex max-w-[92%] gap-2">
      <span className="mt-1 grid size-8 shrink-0 place-items-center rounded-full bg-linear-to-br from-brand-500 to-electric-500 text-white">
        <Sparkles className="size-4" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1 space-y-2">
        {(text || (message.pending && !problem)) && (
          <div className="flex items-start gap-2 rounded-3xl rounded-tl-lg bg-white px-4 py-2.5 shadow-sm ring-1 ring-gray-200/70">
            <p className={cn('flex-1 whitespace-pre-line text-gray-900', !text && 'py-1')}>
              {text || <Thinking />}
            </p>
            {readAloud && text && !message.pending && <ReadAloudButton text={text} />}
          </div>
        )}
        {problem && (
          <p className="rounded-2xl bg-red-50 px-4 py-2.5 text-sm text-red-800 ring-1 ring-red-200">
            {problem}
          </p>
        )}
        {message.workers?.length > 0 && (
          <ul className="space-y-2">
            {message.workers.map((worker) => (
              <AssistantWorkerCard
                key={worker.id}
                worker={worker}
                canBook={canBook}
                onNavigate={onNavigate}
              />
            ))}
          </ul>
        )}
      </div>
    </li>
  );
}
