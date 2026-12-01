export const INK = '#1e2552';
export const DARK = '#2b3467';
export const METAL = '#cdd5ee';
export const BRAND = '#2b7bf6';
export const GOLD = '#ffc23d';
export const MINT = '#1fb989';

export const line = {
  stroke: INK,
  strokeWidth: 3,
  strokeLinejoin: 'round',
  strokeLinecap: 'round',
};
export const thin = { ...line, strokeWidth: 2.5 };

export function shade(hex, amount) {
  const value = parseInt(hex.slice(1), 16);
  const target = amount < 0 ? [30, 37, 82] : [255, 255, 255];
  const weight = Math.abs(amount);
  return `#${[16, 8, 0]
    .map((shift, index) => {
      const channel = (value >> shift) & 255;
      return Math.round(channel + (target[index] - channel) * weight)
        .toString(16)
        .padStart(2, '0');
    })
    .join('')}`;
}
