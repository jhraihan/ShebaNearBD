import { RotateCcw, SendHorizontal, ShieldAlert, Sparkles, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/hooks/auth';
import { useAssistantChat, useAssistantStatus } from '@/hooks/assistant';
import { cn } from '@/lib/cn';
import AssistantMessage from './AssistantMessage';
import VoiceInputButton from './VoiceInputButton';

const MAX_CHARS = 1000;

function Suggestions({ role, onPick }) {
  const { t } = useTranslation();
  const items = t(`assistant.suggestions.${role === 'WORKER' ? 'worker' : 'customer'}`, {
    returnObjects: true,
  });
  return (
    <div className="flex flex-wrap gap-2">
      {(Array.isArray(items) ? items : []).map((item) => (
        <button
          key={item}
          type="button"
          onClick={() => onPick(item)}
          className="rounded-full bg-white px-3.5 py-2 text-sm font-medium text-brand-800 ring-1 ring-brand-200 transition hover:bg-brand-50"
        >
          {item}
        </button>
      ))}
    </div>
  );
}

function ChatPanel({ role, onClose }) {
  const { t } = useTranslation();
  const { data: status } = useAssistantStatus();
  const chat = useAssistantChat();
  const [draft, setDraft] = useState('');
  const listRef = useRef(null);
  const isWorker = role === 'WORKER';

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [chat.messages]);

  const submit = (text) => {
    chat.send(text);
    setDraft('');
  };

  return (
    <section
      role="dialog"
      aria-label={t('assistant.title')}
      className="glass fixed inset-x-2 bottom-2 z-50 flex max-h-[80dvh] flex-col overflow-hidden rounded-3xl shadow-2xl sm:inset-x-auto sm:right-4 sm:bottom-4 sm:w-[26rem]"
    >
      <header className="flex items-center gap-2 bg-linear-to-r from-brand-700 to-brand-600 px-4 py-3 text-white">
        <Sparkles className="size-5" aria-hidden="true" />
        <h2 className="flex-1 font-bold">
          {t('assistant.title')}
          {status?.mode === 'demo' && (
            <span className="ml-2 rounded-full bg-white/20 px-2 py-0.5 text-xs font-semibold">
              {t('assistant.demoBadge')}
            </span>
          )}
        </h2>
        {chat.messages.length > 0 && (
          <button
            type="button"
            onClick={() => chat.reset.mutate()}
            disabled={chat.sending}
            className="rounded-xl p-2 hover:bg-white/15 disabled:opacity-50"
            aria-label={t('assistant.startOver')}
            title={t('assistant.startOver')}
          >
            <RotateCcw className="size-5" aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl p-2 hover:bg-white/15"
          aria-label={t('assistant.close')}
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </header>

      <ol
        ref={listRef}
        className="flex-1 space-y-3 overflow-y-auto bg-gray-50/70 p-4"
        aria-live="polite"
      >
        {chat.messages.length === 0 && (
          <li className="space-y-3">
            <p className="text-gray-700">
              {t(isWorker ? 'assistant.introWorker' : 'assistant.intro')}
            </p>
            {status?.mode === 'demo' && (
              <p className="text-sm text-gray-500">{t('assistant.demoNote')}</p>
            )}
            <Suggestions role={role} onPick={submit} />
          </li>
        )}
        {chat.messages.map((message) => (
          <AssistantMessage
            key={message.id}
            message={message}
            canBook={role === 'CUSTOMER'}
            readAloud={isWorker}
            onNavigate={onClose}
          />
        ))}
      </ol>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit(draft);
        }}
        className="space-y-2 border-t border-gray-200/80 bg-white/90 p-3"
      >
        <p className="flex items-center gap-1.5 text-xs text-gray-500">
          <ShieldAlert className="size-3.5 shrink-0" aria-hidden="true" />
          {t('assistant.privacy')}
          {status && (
            <span className="ml-auto shrink-0">
              {t('assistant.remaining', { count: status.remaining_today })}
            </span>
          )}
        </p>
        <div className="flex items-end gap-2">
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value.slice(0, MAX_CHARS))}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                submit(draft);
              }
            }}
            rows={1}
            placeholder={t('assistant.placeholder')}
            aria-label={t('assistant.placeholder')}
            className="max-h-32 min-h-11 flex-1 resize-none rounded-2xl border border-gray-300 bg-white px-3.5 py-2.5 text-base focus:border-brand-500 focus:ring-2 focus:ring-brand-200 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!draft.trim() || chat.sending}
            aria-label={t('assistant.send')}
            className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-600 text-white transition hover:bg-brand-700 disabled:opacity-40"
          >
            <SendHorizontal className="size-5" aria-hidden="true" />
          </button>
        </div>
        <VoiceInputButton onText={(text) => setDraft((current) => `${current} ${text}`.trim())} />
      </form>
    </section>
  );
}

export default function AssistantChat({ className }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const { data: status } = useAssistantStatus({ enabled: Boolean(user) });

  if (!user || !status?.enabled) return null;

  return open ? (
    <ChatPanel role={user.role} onClose={() => setOpen(false)} />
  ) : (
    <button
      type="button"
      onClick={() => setOpen(true)}
      aria-label={t('assistant.open')}
      className={cn(
        'shine fixed right-4 z-40 inline-flex items-center gap-2 rounded-full bg-linear-to-br from-brand-400 via-brand-500 to-lilac-500 p-3.5 font-semibold text-white shadow-xl shadow-brand-500/30 transition hover:scale-105 active:scale-95 sm:py-3 sm:pr-5 sm:pl-4',
        className ?? 'bottom-4',
      )}
    >
      <Sparkles className="size-5" aria-hidden="true" />
      <span className="hidden sm:inline">{t('assistant.open')}</span>
    </button>
  );
}
