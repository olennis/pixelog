import { useState } from 'react';
import { cn } from '@/lib/utils';
import { useDataStore } from '@/stores/dataStore';
import { useUIStore } from '@/stores/uiStore';
import { getPalette } from '@/constants/colors';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import type { LogEntry } from '@/types';
import { Pencil, Trash2 } from 'lucide-react';

const actionButton =
  'p-1 rounded opacity-40 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-opacity';

export function TodoItem({ log }: { log: LogEntry }) {
  const goal = useDataStore((s) => s.goals.find((g) => g.id === log.goalId));
  const updateLog = useDataStore((s) => s.updateLog);
  const deleteLog = useDataStore((s) => s.deleteLog);
  const showToast = useUIStore((s) => s.showToast);

  const [editing, setEditing] = useState(false);
  const [content, setContent] = useState(log.content);
  const [value, setValue] = useState(log.value?.toString() ?? '');

  const displayText = log.value !== undefined && goal?.unit ? `${log.value}${goal.unit} ${log.content}` : log.content;

  const handleDelete = () => {
    const snapshot = deleteLog(log.id);
    if (!snapshot) return;
    showToast({
      message: '기록을 삭제했습니다.',
      actionLabel: '실행 취소',
      action: () => useDataStore.getState().restoreLog(snapshot),
    });
  };

  const startEdit = () => {
    setContent(log.content);
    setValue(log.value?.toString() ?? '');
    setEditing(true);
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    const n = value.trim() === '' ? null : Number(value);
    updateLog(log.id, { content: content.trim(), value: n === null || !Number.isFinite(n) ? null : n });
    setEditing(false);
  };

  if (editing) {
    return (
      <form
        onSubmit={save}
        data-editing="true"
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            setEditing(false);
          }
        }}
        className="flex items-center gap-2 p-1.5 rounded-md bg-muted/40"
      >
        {goal?.unit && (
          <Input
            type="number"
            step="any"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            aria-label={`수치 (${goal.unit})`}
            placeholder={goal.unit}
            className="w-20 h-8"
          />
        )}
        <Input
          value={content}
          onChange={(e) => setContent(e.target.value)}
          aria-label="한 일"
          className="flex-1 h-8"
          autoFocus
        />
        <Button type="submit" size="sm" disabled={!content.trim()}>
          저장
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(false)}>
          취소
        </Button>
      </form>
    );
  }

  return (
    <div className="group flex items-center gap-3 p-2 rounded-md hover:bg-muted/50 focus-within:bg-muted/50 transition-colors">
      <span
        className="w-3 h-3 rounded-sm flex-shrink-0"
        style={{ backgroundColor: getPalette(goal?.color).fill }}
        aria-hidden="true"
      />
      <span className="flex-1 min-w-0">
        <span className="block text-sm truncate">{displayText}</span>
        <span className="block text-[11px] text-muted-foreground truncate">{goal?.title ?? '삭제된 목표'}</span>
      </span>
      <button onClick={startEdit} className={cn(actionButton, 'hover:bg-muted')} aria-label={`"${log.content}" 기록 수정`}>
        <Pencil className="w-3.5 h-3.5 text-muted-foreground" />
      </button>
      <button
        onClick={handleDelete}
        className={cn(actionButton, 'hover:bg-destructive/15')}
        aria-label={`"${log.content}" 기록 삭제`}
      >
        <Trash2 className="w-3.5 h-3.5 text-destructive" />
      </button>
    </div>
  );
}
