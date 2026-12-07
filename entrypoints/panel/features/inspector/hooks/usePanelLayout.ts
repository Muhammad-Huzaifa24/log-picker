import { useCallback, useEffect, useState } from 'react';

const TALL_SPLIT_BREAKPOINT_PX = 560;
const MIN_LIST_PX = 160;
const MIN_DETAIL_PX = 200;

export function usePanelLayout(containerRef: React.RefObject<HTMLElement | null>) {
  const [panelHeight, setPanelHeight] = useState<number>(() => window.innerHeight);
  const [splitRatio, setSplitRatio] = useState<number>(0.42);
  const [dragging, setDragging] = useState(false);

  const isSplitMode = panelHeight >= TALL_SPLIT_BREAKPOINT_PX;

  useEffect(() => {
    const update = () => {
      const el = containerRef.current;
      setPanelHeight(el ? el.clientHeight : window.innerHeight);
    };
    update();

    const observer = new ResizeObserver(update);
    if (containerRef.current) observer.observe(containerRef.current);
    window.addEventListener('resize', update);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [containerRef]);

  const startResize = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isSplitMode) return;
      e.preventDefault();
      setDragging(true);
    },
    [isSplitMode],
  );

  useEffect(() => {
    if (!dragging) return;

    const handleMove = (e: PointerEvent) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.height <= 0) return;
      const rawPx = e.clientY - rect.top;
      const maxListPx = Math.max(MIN_LIST_PX, rect.height - MIN_DETAIL_PX);
      const clampedPx = Math.min(Math.max(rawPx, MIN_LIST_PX), maxListPx);
      setSplitRatio(clampedPx / rect.height);
    };

    const handleUp = () => setDragging(false);

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [containerRef, dragging]);

  return {
    isSplitMode,
    splitRatio,
    dragging,
    startResize,
    adjustSplitBy: (deltaRatio: number) =>
      setSplitRatio((prev) => Math.min(0.75, Math.max(0.22, prev + deltaRatio))),
  };
}

