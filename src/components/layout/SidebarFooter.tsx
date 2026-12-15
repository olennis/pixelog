import { useRef, useState } from 'react';
import { Sun, Moon, Download, Upload } from 'lucide-react';
import { useUIStore } from '@/stores/uiStore';
import { backupCurrentData, useDataStore } from '@/stores/dataStore';
import { buildExport, parseImport } from '@/lib/data';
import type { AppData } from '@/types';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { todayString } from '@/utils/date';

const iconButton =
  'p-1.5 rounded-md hover:bg-muted transition-colors text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

interface PendingImport {
  data: AppData;
  fileName: string;
  exportedAt: string | null;
}

export function SidebarFooter() {
  const theme = useUIStore((s) => s.theme);
  const toggleTheme = useUIStore((s) => s.toggleTheme);
  const showToast = useUIStore((s) => s.showToast);
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<PendingImport | null>(null);

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(buildExport(useDataStore.getState()), null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pixelog-backup-${todayString()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast({ message: '백업 파일을 내보냈습니다.' });
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    let text: string;
    try {
      text = await file.text();
    } catch {
      showToast({ message: '파일을 읽지 못했습니다. 기존 데이터는 그대로입니다.' });
      return;
    }
    const result = parseImport(text);
    if (!result.ok) {
      showToast({ message: `가져오기 실패: ${result.error} 기존 데이터는 그대로입니다.` });
      return;
    }
    setPending({ data: result.data, fileName: file.name, exportedAt: result.exportedAt });
  };

  const confirmImport = () => {
    if (!pending) return;
    if (!backupCurrentData()) {
      showToast({ message: '현재 데이터를 백업하지 못해 가져오기를 취소했습니다.' });
      return;
    }
    useDataStore.getState().replaceAll(pending.data);
    showToast({ message: '백업을 가져왔습니다.' });
  };

  const current = useDataStore.getState();
  const exportedAt = pending?.exportedAt ? pending.exportedAt.slice(0, 10) : '날짜 미상';

  return (
    <div className="p-2 border-t border-border flex items-center gap-1">
      <button
        onClick={toggleTheme}
        className={iconButton}
        aria-label={theme === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환'}
        title={theme === 'dark' ? '라이트 모드' : '다크 모드'}
      >
        {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
      </button>
      <div className="ml-auto flex items-center gap-1">
        <button onClick={handleExport} className={iconButton} aria-label="백업 내보내기 (JSON)" title="백업 내보내기">
          <Download size={16} />
        </button>
        <button
          onClick={() => fileRef.current?.click()}
          className={iconButton}
          aria-label="백업 가져오기 (JSON)"
          title="백업 가져오기"
        >
          <Upload size={16} />
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          tabIndex={-1}
          onChange={handleFile}
        />
      </div>

      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(open) => !open && setPending(null)}
        title="백업 가져오기"
        description={
          pending
            ? `"${pending.fileName}" (${exportedAt})의 목표 ${pending.data.goals.length}개, 기록 ${pending.data.logs.length}개, 주간 태스크 ${pending.data.weekTasks.length}개로 현재 데이터(목표 ${current.goals.length}개, 기록 ${current.logs.length}개)를 바꿉니다. 현재 데이터는 이 브라우저에 백업 사본으로 한 번 보관됩니다.`
            : ''
        }
        confirmLabel="가져오기"
        cancelLabel="취소"
        onConfirm={confirmImport}
        variant="destructive"
      />
    </div>
  );
}
