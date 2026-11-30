import { mockRequest } from './utils';
import { workers } from './workers';

let used = 0;
const DAILY_LIMIT = 30;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function mockAssistantStatus() {
  return mockRequest({
    enabled: true,
    mode: 'demo',
    remaining_today: DAILY_LIMIT - used,
    daily_limit: DAILY_LIMIT,
  });
}

export function mockAssistantReset() {
  return mockRequest(null);
}

function acWorkers() {
  return workers
    .filter((w) => w.availability_status !== 'OFFLINE')
    .filter((w) => w.skills.some((s) => s.category_slug === 'ac-repair'))
    .sort((a, b) => b.trust_score - a.trust_score)
    .slice(0, 3);
}

function replyFor(text) {
  const asksAboutAc = /\bac\b|এসি|cool|ঠান্ডা/i.test(text);
  const bangla = /[ঀ-৿]/.test(text);
  if (asksAboutAc) {
    const found = acWorkers();
    const names = found.map((w) => `${w.display_name} (${w.trust_score})`).join(', ');
    return {
      text: bangla
        ? `এসি মেরামতের জন্য এই কর্মীরা ভালো: ${names}। নিচের কার্ড থেকে বুক চাপুন।`
        : `For AC repair, these workers are a good fit: ${names}. Press Book on a card below.`,
      workers: found,
    };
  }
  return {
    text: bangla
      ? 'আমি কর্মী খুঁজতে, ট্রাস্ট স্কোর বোঝাতে আর আপনার বুকিংয়ের খবর দিতে পারি। কী দরকার বলুন।'
      : 'I can find workers, explain trust scores and tell you about your bookings. What do you need?',
    workers: [],
  };
}

export async function* mockAssistantReply(text) {
  used += 1;
  await sleep(400);
  const { text: answer, workers: found } = replyFor(text);
  const id = `mock-${Date.now()}`;
  const words = answer.split(' ');
  for (let index = 0; index < words.length; index += 3) {
    await sleep(60);
    yield { type: 'delta', id, text: `${words.slice(index, index + 3).join(' ')} ` };
  }
  yield { type: 'message', id, text: answer };
  if (found.length > 0) yield { type: 'workers', workers: found };
  yield { type: 'done' };
}
