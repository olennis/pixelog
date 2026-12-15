import { useCallback, useEffect, useState } from 'react';
import { useUIStore } from '@/stores/uiStore';

/** 사이드바 우측 핸들 드래그 리사이즈 (연간/주간 사이드바 공용) */
export function useSidebarResize() {
  const setSidebarWidth = useUIStore((s) => s.setSidebarWidth);
  const [isResizing, setIsResizing] = useState(false);

  const handleMouseDown = useCallback(() => setIsResizing(true), []);

  useEffect(() => {
    if (!isResizing) return;
    const onMove = (e: MouseEvent) => setSidebarWidth(e.clientX);
    const onUp = () => setIsResizing(false);
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    return () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [isResizing, setSidebarWidth]);

  return { handleMouseDown };
}
