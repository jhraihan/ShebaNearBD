import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import i18n from '@/i18n';
import { tokens } from '@/api/tokens';
import { API_BASE_URL, USE_MOCKS } from '@/lib/config';
import { mockAssistantReply, mockAssistantReset, mockAssistantStatus } from '@/mocks/assistant';
import { api, apiOrMock } from './request';

const STATUS_KEY = ['assistant', 'status'];
let nextLocalId = 0;

export function useAssistantStatus({ enabled = true } = {}) {
  return useQuery({
    queryKey: STATUS_KEY,
    queryFn: () =>
      apiOrMock(
        () => api.get('/assistant/status/'),
        () => mockAssistantStatus(),
      ),
    enabled,
    staleTime: 60_000,
  });
}

function httpError(status, data) {
  const error = new Error(data?.detail ?? 'Request failed');
  error.response = { status, data };
  return error;
}

async function postMessage(text, signal) {
  const send = () =>
    fetch(`${API_BASE_URL}/assistant/messages/`, {
      method: 'POST',
      signal,
      headers: {
        'Content-Type': 'application/json',
        'Accept-Language': i18n.language,
        Authorization: `Bearer ${tokens.getAccess()}`,
      },
      body: JSON.stringify({ text }),
    });
  let response = await send();
  if (response.status === 401) {
    await api.get('/assistant/status/');
    response = await send();
  }
  if (!response.ok) {
    throw httpError(response.status, await response.json().catch(() => ({})));
  }
  return response.body;
}

export async function* readLines(body) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  for (;;) {
    const { value, done } = await reader.read();
    buffer += decoder.decode(value ?? new Uint8Array(), { stream: !done });
    const lines = buffer.split('\n');
    buffer = lines.pop();
    for (const line of lines) if (line.trim()) yield JSON.parse(line);
    if (done) break;
  }
  if (buffer.trim()) yield JSON.parse(buffer);
}

async function* replyEvents(text, signal) {
  if (USE_MOCKS) {
    yield* mockAssistantReply(text);
    return;
  }
  yield* readLines(await postMessage(text, signal));
}

function applyEvent(message, event) {
  if (event.type === 'delta' || event.type === 'message') {
    const parts = { ...message.parts };
    parts[event.id] = event.type === 'delta' ? (parts[event.id] ?? '') + event.text : event.text;
    return { ...message, parts };
  }
  if (event.type === 'workers') return { ...message, workers: event.workers };
  if (event.type === 'error') return { ...message, errorCode: event.code };
  return message;
}

export function messageText(message) {
  return Object.values(message.parts ?? {})
    .map((part) => part.trim())
    .filter(Boolean)
    .join('\n\n');
}

export function useAssistantChat() {
  const queryClient = useQueryClient();
  const [messages, setMessages] = useState([]);
  const [sending, setSending] = useState(false);
  const controllerRef = useRef(null);

  useEffect(() => () => controllerRef.current?.abort(), []);

  const update = (id, change) =>
    setMessages((current) => current.map((m) => (m.id === id ? change(m) : m)));

  const send = async (text) => {
    const clean = text.trim();
    if (!clean || sending) return;
    const replyId = `assistant-${(nextLocalId += 1)}`;
    setMessages((current) => [
      ...current,
      { id: `user-${replyId}`, role: 'user', text: clean },
      { id: replyId, role: 'assistant', parts: {}, workers: [], pending: true },
    ]);
    setSending(true);
    controllerRef.current = new AbortController();
    try {
      for await (const event of replyEvents(clean, controllerRef.current.signal)) {
        update(replyId, (message) => applyEvent(message, event));
      }
    } catch (error) {
      if (error.name !== 'AbortError') update(replyId, (message) => ({ ...message, error }));
    } finally {
      update(replyId, (message) => ({ ...message, pending: false }));
      setSending(false);
      queryClient.invalidateQueries({ queryKey: STATUS_KEY });
    }
  };

  const reset = useMutation({
    mutationFn: () =>
      apiOrMock(
        () => api.post('/assistant/reset/'),
        () => mockAssistantReset(),
      ),
    onSuccess: () => setMessages([]),
  });

  return { messages, sending, send, reset };
}
