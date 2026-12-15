import { useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import { WeekTaskItem } from './WeekTaskItem';
import { useDataStore } from '@/stores/dataStore';
import { useUIStore } from '@/stores/uiStore';
import { parseDate, DAY_NAMES, getMonthName } from '@/utils/date';

interface WeekDayColumnProps {
  date: string;
  dayIndex: number; // 0=월 ~ 6=일
}

export function WeekDayColumn({ date, dayIndex }: WeekDayColumnProps) {
  const weekTasks = useDataStore((s) => s.weekTasks);
  const moveWeekTask = useDataStore((s) => s.moveWeekTask);
  const today = useUIStore((s) => s.today);
  const [isDragOver, setIsDragOver] = useState(false);

  const { month, day } = parseDate(date);
  const todayCell = date === today;
  const dayTasks = useMemo(() => weekTasks.filter((t) => t.date === date), [weekTasks, date]);

  return (
    <section
      aria-label={`${getMonthName(month - 1)} ${day}일 ${DAY_NAMES[dayIndex]}요일${todayCell ? ' (오늘)' : ''}`}
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOver(false);
        const taskId = e.dataTransfer.getData('weekTaskId');
        if (taskId) moveWeekTask(taskId, date);
      }}
      className={cn(
        'flex-1 flex flex-col min-w-0 border-r border-border/40 last:border-r-0 transition-colors',
        isDragOver && 'bg-primary/5 ring-2 ring-inset ring-primary/30'
      )}
    >
      <div className={cn('flex flex-col items-center py-2 border-b border-border/40', todayCell && 'bg-primary/10')}>
        <span className="text-xs text-muted-foreground">{DAY_NAMES[dayIndex]}</span>
        <span
          className={cn(
            'text-sm font-semibold mt-0.5 w-6 h-6 flex items-center justify-center rounded-full tabular-nums',
            todayCell && 'bg-primary text-primary-foreground'
          )}
        >
          {day}
        </span>
      </div>

      <div className="flex-1 p-1 overflow-y-auto">
        {dayTasks.length === 0 && isDragOver && (
          <div className="text-xs text-primary text-center py-8">여기에 드롭</div>
        )}
        <ul className="space-y-0.5">
          {dayTasks.map((task) => (
            <li key={task.id}>
              <WeekTaskItem task={task} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
