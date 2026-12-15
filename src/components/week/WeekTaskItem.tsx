import { cn } from '@/lib/utils';
import { useDataStore } from '@/stores/dataStore';
import { useUIStore } from '@/stores/uiStore';
import { getPalette } from '@/constants/colors';
import type { WeekTask } from '@/types';
import { Check, Trash2, GripVertical } from 'lucide-react';

const actionButton =
  'opacity-40 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded transition-opacity';

export function WeekTaskItem({ task }: { task: WeekTask }) {
  const goal = useDataStore((s) => (task.goalId ? s.goals.find((g) => g.id === task.goalId) : undefined));
  const toggleWeekTask = useDataStore((s) => s.toggleWeekTask);
  const moveWeekTask = useDataStore((s) => s.moveWeekTask);
  const deleteWeekTask = useDataStore((s) => s.deleteWeekTask);
  const showToast = useUIStore((s) => s.showToast);
  const fill = goal ? getPalette(goal.color) : null;

  const handleDelete = () => {
    const snapshot = deleteWeekTask(task.id);
    if (!snapshot) return;
    showToast({
      message: snapshot.log ? '태스크와 연결된 기록을 삭제했습니다.' : '태스크를 삭제했습니다.',
      actionLabel: '실행 취소',
      action: () => useDataStore.getState().restoreWeekTask(snapshot),
    });
  };

  return (
    <div
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData('weekTaskId', task.id);
        e.dataTransfer.effectAllowed = 'move';
      }}
      className={cn(
        'group flex items-center gap-2 px-2 py-1.5 rounded-md cursor-grab active:cursor-grabbing',
        'hover:bg-muted/50 focus-within:bg-muted/50 transition-colors'
      )}
    >
      <GripVertical className="w-3.5 h-3.5 text-muted-foreground/60 flex-shrink-0" aria-hidden="true" />

      <button
        onClick={() => toggleWeekTask(task.id)}
        role="checkbox"
        aria-checked={task.completed}
        aria-label={`${task.content} 완료${goal && task.date ? ' (완료 시 연간 기록 생성)' : ''}`}
        className={cn(
          'w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors flex-shrink-0',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background',
          task.completed
            ? fill
              ? 'border-transparent'
              : 'border-primary bg-primary'
            : 'border-muted-foreground/40 hover:border-primary'
        )}
        style={task.completed && fill ? { backgroundColor: fill.fill, color: fill.onFill } : undefined}
      >
        {task.completed && (
          <Check className={cn('w-3 h-3', !fill && 'text-primary-foreground')} strokeWidth={3} aria-hidden="true" />
        )}
      </button>

      {fill && (
        <span
          className="w-2 h-2 rounded-sm flex-shrink-0"
          style={{ backgroundColor: fill.fill }}
          title={goal?.title}
          aria-hidden="true"
        />
      )}

      <span className={cn('text-sm flex-1 truncate', task.completed && 'line-through text-muted-foreground')}>
        {task.content}
      </span>

      {task.date && (
        <button
          onClick={() => moveWeekTask(task.id, null)}
          className={cn(actionButton, 'text-xs text-muted-foreground hover:text-foreground px-1')}
          aria-label={`${task.content} 날짜 해제${task.completed && task.linkedLogId ? ' (연결된 기록도 삭제)' : ''}`}
        >
          해제
        </button>
      )}

      <button
        onClick={handleDelete}
        className={cn(actionButton, 'p-0.5 hover:bg-destructive/15')}
        aria-label={`${task.content} 삭제`}
      >
        <Trash2 className="w-3.5 h-3.5 text-destructive" />
      </button>
    </div>
  );
}
