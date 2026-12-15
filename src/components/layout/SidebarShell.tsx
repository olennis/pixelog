import type { ReactNode } from 'react';
import { useUIStore } from '@/stores/uiStore';
import { useSidebarResize } from '@/hooks/useSidebarResize';
import { SidebarFooter } from './SidebarFooter';

/** 연간/주간 사이드바 공통 틀: 폭, 리사이즈 핸들, 하단 (테마·백업) */
export function SidebarShell({ children, label }: { children: ReactNode; label: string }) {
  const sidebarWidth = useUIStore((s) => s.sidebarWidth);
  const setSidebarWidth = useUIStore((s) => s.setSidebarWidth);
  const { handleMouseDown } = useSidebarResize();

  return (
    <aside
      aria-label={label}
      className="h-full border-r border-border bg-muted/20 flex flex-col relative flex-shrink-0"
      style={{ width: sidebarWidth }}
    >
      <div className="flex-1 min-h-0 flex flex-col">{children}</div>
      <SidebarFooter />
      <div
        aria-hidden="true"
        title="드래그해서 폭 조절 (더블클릭: 기본 폭)"
        className="absolute top-0 -right-1 w-2 h-full cursor-col-resize flex justify-center group/handle"
        onMouseDown={handleMouseDown}
        onDoubleClick={() => setSidebarWidth(180)}
      >
        <div className="w-px h-full bg-transparent group-hover/handle:bg-primary/60 transition-colors" />
      </div>
    </aside>
  );
}
