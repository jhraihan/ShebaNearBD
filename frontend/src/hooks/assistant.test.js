import { describe, expect, it } from 'vitest';
import { messageText, readLines } from './assistant';

function streamOf(chunks) {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      chunks.forEach((chunk) => controller.enqueue(encoder.encode(chunk)));
      controller.close();
    },
  });
}

async function collect(body) {
  const events = [];
  for await (const event of readLines(body)) events.push(event);
  return events;
}

describe('messageText', () => {
  it('joins the reply parts in order and skips empty ones', () => {
    const message = { parts: { m1: 'First part. ', m2: '  ', m3: 'Second part.' } };
    expect(messageText(message)).toBe('First part.\n\nSecond part.');
  });

  it('handles a reply with no text yet', () => {
    expect(messageText({ parts: {} })).toBe('');
  });
});

describe('readLines', () => {
  it('rebuilds events split across network chunks', async () => {
    const events = await collect(
      streamOf(['{"type":"delta","id":"m1","te', 'xt":"এসি"}\n{"type":"do', 'ne"}\n']),
    );
    expect(events).toEqual([{ type: 'delta', id: 'm1', text: 'এসি' }, { type: 'done' }]);
  });

  it('reads a last line without a newline', async () => {
    expect(await collect(streamOf(['{"type":"done"}']))).toEqual([{ type: 'done' }]);
  });
});
