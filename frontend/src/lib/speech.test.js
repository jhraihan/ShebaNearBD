import { describe, expect, it } from 'vitest';
import { recognitionErrorKey, splitForSpeech, textLanguage } from './speech';

describe('speech helpers', () => {
  it('reads the language from the text, not the app setting', () => {
    expect(textLanguage('আমার এসি ঠান্ডা হচ্ছে না')).toBe('bn');
    expect(textLanguage('My AC is broken', 'bn')).toBe('en');
    expect(textLanguage('', 'bn')).toBe('bn');
  });

  it('splits long text into short sentences so Chrome does not cut it off', () => {
    const long = `${'এটি একটি লম্বা বাক্য। '.repeat(20)}শেষ।`;
    const chunks = splitForSpeech(long);

    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.every((chunk) => chunk.length <= 200)).toBe(true);
    expect(chunks.join(' ')).toContain('শেষ।');
  });

  it('maps browser errors to helpful messages', () => {
    expect(recognitionErrorKey('not-allowed')).toBe('voice.errors.blocked');
    expect(recognitionErrorKey('network')).toBe('voice.errors.network');
    expect(recognitionErrorKey('aborted')).toBeNull();
  });
});
