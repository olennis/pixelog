import { memo } from 'react';
import { cn } from '@/lib/utils';
import { TodoEntry } from './TodoEntry';
import type { Goal, LogEntry } from '@/types';
import { getPalette } from '@/constants/colors';

/** 셀 안 항목 한 줄 높이(16px) + 간격(2px) */
export const CELL_ITEM_HEIGHT = 18;
/** 셀 세로 패딩(6px × 2) + 행 보더 1px */
export const CELL_VERTICAL_CHROME = 13;

export function itemsThatFit(rowHeight: number): number {
  return Math.max(0, Math.floor((rowHeight - CELL_VERTICAL_CHROME + 2) / CELL_ITEM_HEIGHT));
}

/** 보여줄 항목 수와 "+N" 개수. 넘치면 마지막 한 줄을 "+N"에 양보한다. */
export function visibleSplit(total: number, fit: number): { shown: number; rest: number } {
  if (total <= fit) return { shown: total, rest: 0 };
  const shown = Math.max(fit - 1, 0);
  return { shown, rest: total - shown };
}

interface DayCellProps {
  date: string | null;
  label: string;
  logs: LogEntry[];
  goalsById: Map<string, Goal>;
  isToday: boolean;
  isActive: boolean;
  fit: number;
}

function dominantGoalId(logs: LogEntry[]): string {
  const counts = new Map<string, number>();
  let best = logs[0].goalId;
  for (const l of logs) {
    const c = (counts.get(l.goalId) ?? 0) + 1;
    counts.set(l.goalId, c);
    if (c > (counts.get(best) ?? 0)) best = l.goalId;
  }
  return best;
}

export const DayCell = memo(function DayCell({
  date,
  label,
  logs,
  goalsById,
  isToday,
  isActive,
  fit,
}: DayCellProps) {
  if (!date) {
    return (
      <td
        aria-hidden="true"
        className="cell-void border-r border-border/30"
        style={{ minWidth: 'var(--cell-width)', maxWidth: 'var(--cell-width)' }}
      />
    );
  }

  const total = logs.length;
  const filled = total > 0;
  const dominantColor = filled ? goalsById.get(dominantGoalId(logs))?.color : undefined;
  const fill = filled ? getPalette(dominantColor) : null;
  const { shown, rest } = visibleSplit(total, fit);

  const shadows: string[] = [];
  if (filled) shadows.push('inset 0 0 0 1px rgb(0 0 0 / 0.10)');
  if (isToday) shadows.push('inset 0 0 0 2px hsl(var(--foreground))');

  return (
    <td
      role="gridcell"
      data-date={date}
      tabIndex={isActive ? 0 : -1}
      aria-label={`${label}${isToday ? ' (오늘)' : ''}, 기록 ${total}개`}
      aria-current={isToday ? 'date' : undefined}
      className={cn(
        'relative h-full p-1.5 align-top cursor-pointer border-r border-border/30',
        'outline-none focus-visible:z-10 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-0 focus-visible:outline-ring',
        !filled && 'hover:bg-muted/60'
      )}
      style={{
        minWidth: 'var(--cell-width)',
        maxWidth: 'var(--cell-width)',
        backgroundColor: fill?.fill,
        color: fill?.onFill,
        boxShadow: shadows.length ? shadows.join(', ') : undefined,
      }}
    >
      <div className="flex flex-col gap-0.5 overflow-hidden h-full w-full" aria-hidden="true">
        {logs.slice(0, shown).map((log) => {
          const goal = goalsById.get(log.goalId);
          return (
            <TodoEntry
              key={log.id}
              content={log.content}
              value={log.value}
              unit={goal?.unit}
              markerColor={goal?.color !== dominantColor ? getPalette(goal?.color).fill : undefined}
            />
          );
        })}
        {rest > 0 && fit > 0 && (
          <span className="text-[11px] leading-4 font-semibold tabular-nums">
            {shown === 0 ? `${total}개` : `+${rest}`}
          </span>
        )}
      </div>
    </td>
  );
});
