import { useCallback, useEffect } from 'react';

const REACH = 260;
const IDLE_AFTER = 4000;

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const isField = (target) =>
  target instanceof HTMLElement && target.matches('input, textarea, select');

export default function useMascotMotion(ref, flip) {
  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const shy = (event) => {
      if (isField(event.target) && event.target.type === 'password') node.dataset.shy = '';
    };
    const unshy = () => delete node.dataset.shy;
    window.addEventListener('focusin', shy);
    window.addEventListener('focusout', unshy);
    return () => {
      window.removeEventListener('focusin', shy);
      window.removeEventListener('focusout', unshy);
    };
  }, [ref]);

  useEffect(() => {
    const node = ref.current;
    if (!node || prefersReducedMotion()) return undefined;
    let frame = 0;
    let idle = 0;
    let point = null;

    const look = () => {
      frame = 0;
      const box = node.getBoundingClientRect();
      const dx = point.x - (box.left + box.width / 2);
      const dy = point.y - (box.top + box.height * 0.34);
      const distance = Math.hypot(dx, dy) || 1;
      const strength = Math.min(distance / REACH, 1) / distance;
      node.style.setProperty('--look-x', ((flip ? -dx : dx) * strength).toFixed(3));
      node.style.setProperty('--look-y', (dy * strength).toFixed(3));
    };
    const rest = () => {
      delete node.dataset.tracking;
      node.style.removeProperty('--look-x');
      node.style.removeProperty('--look-y');
    };
    const follow = (event) => {
      point = { x: event.clientX, y: event.clientY };
      node.dataset.tracking = '';
      clearTimeout(idle);
      idle = setTimeout(rest, IDLE_AFTER);
      if (!frame) frame = requestAnimationFrame(look);
    };

    const watch = (event) => {
      if (!isField(event.target)) return;
      const box = event.target.getBoundingClientRect();
      follow({
        clientX: box.left + Math.min(box.width / 2, 120),
        clientY: box.top + box.height / 2,
      });
    };

    window.addEventListener('pointermove', follow, { passive: true });
    window.addEventListener('focusin', watch);
    return () => {
      window.removeEventListener('pointermove', follow);
      window.removeEventListener('focusin', watch);
      cancelAnimationFrame(frame);
      clearTimeout(idle);
    };
  }, [ref, flip]);

  return useCallback(() => {
    const node = ref.current;
    if (!node || 'hop' in node.dataset || prefersReducedMotion()) return;
    node.dataset.hop = '';
    setTimeout(() => delete node.dataset.hop, 750);
  }, [ref]);
}
