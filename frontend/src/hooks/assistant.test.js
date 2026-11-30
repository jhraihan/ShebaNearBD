import { describe, expect, it } from 'vitest';
import { messageText } from './assistant';

describe('messageText', () => {
  it('joins the reply parts in order and skips empty ones', () => {
    const message = { parts: { m1: 'First part. ', m2: '  ', m3: 'Second part.' } };
    expect(messageText(message)).toBe('First part.\n\nSecond part.');
  });

  it('handles a reply with no text yet', () => {
    expect(messageText({ parts: {} })).toBe('');
  });
});
