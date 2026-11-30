import { describe, expect, it } from 'vitest';
import { keyToBytes, pushSupported } from './push';

describe('push helpers', () => {
  it('turns a base64url VAPID key into bytes', () => {
    const bytes = keyToBytes('AQIDBP8');
    expect(Array.from(bytes)).toEqual([1, 2, 3, 4, 255]);
  });

  it('reports no push support when the browser lacks it', () => {
    expect(pushSupported()).toBe(false);
  });
});
