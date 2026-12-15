import { useRef, useState, useEffect } from 'react';
import { useUIStore } from '@/stores/uiStore';

/** 한 제스처(트랙패드 핀치 등 연속 이벤트)에 한 단계만 움직이도록 하는 간격 */
const ZOOM_THROTTLE_MS = 180;

/**
 * - Ctrl/⌘ + 휠(트랙패드 핀치 포함)만 줌. 브라우저 페이지 줌은 막는다.
 * - 수식키 없는 세로 휠은 그리드 가로 스크롤로 넘긴다(그리드는 세로 스크롤이 없음).
 * React onWheel은 passive라 preventDefault가 안 되므로 네이티브 리스너를 쓴다.
 */
export function useGridZoom(columns: number, labelWidth: number = 0) {
  const zoomLevel = useUIStore((s) => s.zoomLevel);
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      setContainerWidth(entries[0].contentRect.width);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    let last = 0;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const now = performance.now();
        if (now - last < ZOOM_THROTTLE_MS || e.deltaY === 0) return;
        last = now;
        const { zoomIn, zoomOut } = useUIStore.getState();
        if (e.deltaY < 0) zoomIn();
        else zoomOut();
        return;
      }
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && el.scrollWidth > el.clientWidth) {
        e.preventDefault();
        el.scrollLeft += e.deltaY;
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const cellWidth =
    containerWidth > 0 ? Math.floor(((containerWidth - labelWidth) / columns) * zoomLevel) : 0;

  return { containerRef, containerWidth, cellWidth };
}
