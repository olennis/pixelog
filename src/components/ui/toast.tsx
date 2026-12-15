import { useEffect } from 'react';
import { X } from 'lucide-react';
import { useUIStore } from '@/stores/uiStore';
import { useStorageStatus } from '@/stores/dataStore';

const TOAST_MS = 6000;

/** 하단 알림 (삭제 실행 취소, 백업 결과 등) */
export function ToastHost() {
  const toast = useUIStore((s) => s.toast);
  const dismiss = useUIStore((s) => s.dismissToast);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(dismiss, TOAST_MS);
    return () => clearTimeout(t);
  }, [toast, dismiss]);

  return (
    <div role="status" aria-live="polite" className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[60]">
      {toast && (
        <div key={toast.id} className="flex items-center gap-3 rounded-lg border border-border bg-popover text-popover-foreground shadow-lg px-4 py-2 text-sm">
          <span>{toast.message}</span>
          {toast.action && toast.actionLabel && (
            <button
              className="font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
              onClick={() => {
                toast.action?.();
                dismiss();
              }}
            >
              {toast.actionLabel}
            </button>
          )}
          <button onClick={dismiss} aria-label="알림 닫기" className="text-muted-foreground hover:text-foreground rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

/** 저장 실패·손상 알림 (사라지지 않음) */
export function StorageBanner() {
  const error = useStorageStatus((s) => s.error);
  const setError = useStorageStatus((s) => s.setError);
  if (!error) return null;
  return (
    <div role="alert" className="fixed top-2 left-1/2 -translate-x-1/2 z-[60] max-w-xl flex items-start gap-3 rounded-lg bg-destructive text-destructive-foreground shadow-lg px-4 py-2 text-sm">
      <span>{error}</span>
      <button onClick={() => setError(null)} aria-label="저장 알림 닫기" className="rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive-foreground">
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
