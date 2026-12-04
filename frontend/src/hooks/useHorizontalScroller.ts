import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Smooth horizontal scroller with cubic-out animation, drag-to-scroll, and edge detection.
 */
export function useHorizontalScroller(itemCount: number) {
  const ref = useRef<HTMLDivElement>(null);
  const animRef = useRef<number | null>(null);
  const draggedRef = useRef(false);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  const updateBounds = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 4);
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateBounds();
    const el = ref.current;
    if (!el) return;
    el.addEventListener('scroll', updateBounds, { passive: true });
    window.addEventListener('resize', updateBounds);
    return () => {
      el.removeEventListener('scroll', updateBounds);
      window.removeEventListener('resize', updateBounds);
      if (animRef.current !== null) cancelAnimationFrame(animRef.current);
    };
  }, [itemCount, updateBounds]);

  const scrollByDir = (dir: -1 | 1) => {
    const el = ref.current;
    if (!el) return;
    if (animRef.current !== null) cancelAnimationFrame(animRef.current);

    const start = el.scrollLeft;
    const distance = dir * Math.max(280, el.clientWidth * 0.72);
    const maxScroll = el.scrollWidth - el.clientWidth;
    const target = Math.max(0, Math.min(maxScroll, start + distance));
    const delta = target - start;
    if (Math.abs(delta) < 1) return;

    const duration = 460;
    const startTime = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      el.scrollLeft = start + delta * eased;
      if (t < 1) {
        animRef.current = requestAnimationFrame(step);
      } else {
        animRef.current = null;
      }
    };
    animRef.current = requestAnimationFrame(step);
  };

  const onMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !ref.current) return;
    if (animRef.current !== null) {
      cancelAnimationFrame(animRef.current);
      animRef.current = null;
    }
    const el = ref.current;
    const startX = e.clientX;
    const startScroll = el.scrollLeft;
    draggedRef.current = false;

    const onMove = (ev: MouseEvent) => {
      const dx = ev.clientX - startX;
      if (Math.abs(dx) > 6) draggedRef.current = true;
      if (draggedRef.current) el.scrollLeft = startScroll - dx;
    };

    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      setTimeout(() => {
        draggedRef.current = false;
      }, 0);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const onClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (draggedRef.current) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  return { ref, canLeft, canRight, scrollByDir, onMouseDown, onClickCapture };
}
