import { describe, expect, it } from 'vitest';
import { shrinkImage } from './images';

describe('shrinkImage', () => {
  it('returns non-image files unchanged', async () => {
    const file = new File(['%PDF'], 'doc.pdf', { type: 'application/pdf' });
    expect(await shrinkImage(file)).toBe(file);
  });

  it('falls back to the original when the browser cannot decode it', async () => {
    const file = new File(['not really a jpeg'], 'broken.jpg', { type: 'image/jpeg' });
    expect(await shrinkImage(file)).toBe(file);
  });
});
