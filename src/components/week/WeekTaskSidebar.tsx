import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { WeekTaskItem } from './WeekTaskItem';
import { useDataStore } from '@/stores/dataStore';
import { useUIStore } from '@/stores/uiStore';
import { Input } from '@/components/ui/input';
import { SidebarShell } from '@/components/layout/SidebarShell';
import { getPalette } from '@/constants/colors';
import { getWeekDates, parseDate } from '@/utils/date';

export function WeekTaskSidebar() {
  const currentWeekStart = useUIStore((s) => s.currentWeekStart);
  const weekTasks = useDataStore((s) => s.weekTasks);
  const goals = useDataStore((s) => s.goals);
  const addWeekTask = useDataStore((s) => s.addWeekTask);
  const [newTask, setNewTask] = useState('');
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null);

  // 주가 연도를 걸치면(12/29~1/4 등) 두 해의 목표를 모두 보여 준다.
  // 완료 시 기록은 그 날짜 연도의 이어받은 목표로 붙는다 (resolveGoalForDate).
  const weekDates = getWeekDates(currentWeekStart);
  const startYear = parseDate(weekDates[0]).year;
  const endYear = parseDate(weekDates[6]).year;
  const spansYears = startYear !== endYear;
  const weekGoals = useMemo(
    () => goals.filter((g) => g.year === startYear || g.year === endYear),
    [goals, startYear, endYear]
  );
  const unassignedTasks = useMemo(() => weekTasks.filter((t) => t.date === null), [weekTasks]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.trim()) return;
    addWeekTask(newTask, selectedGoalId);
    setNewTask('');
  };

  return (
    <SidebarShell label="주간 태스크">
      <div className="flex items-center justify-between px-3 h-[60px] border-b border-border flex-shrink-0">
        <h2 className="text-sm font-semibold">태스크</h2>
      </div>

      <form onSubmit={handleAdd} className="p-2 border-b border-border flex-shrink-0">
        <div className="flex gap-1.5">
          <Input
            value={newTask}
            onChange={(e) => setNewTask(e.target.value)}
            placeholder="새 태스크..."
            aria-label="새 태스크"
            className="h-8 text-sm"
          />
          <button
            type="submit"
            disabled={!newTask.trim()}
            aria-label="태스크 추가"
            className="h-8 w-8 flex items-center justify-center rounded-md bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-40 disabled:pointer-events-none transition-colors flex-shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        {weekGoals.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1.5" role="group" aria-label="연결할 목표 (선택)">
            {weekGoals.map((goal) => (
              <button
                key={goal.id}
                type="button"
                aria-pressed={selectedGoalId === goal.id}
                onClick={() => setSelectedGoalId(selectedGoalId === goal.id ? null : goal.id)}
                className={cn(
                  'inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-xs transition-colors max-w-full',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  selectedGoalId === goal.id
                    ? 'bg-muted ring-2 ring-foreground text-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <span
                  className="w-1.5 h-1.5 rounded-sm flex-shrink-0"
                  style={{ backgroundColor: getPalette(goal.color).fill }}
                  aria-hidden="true"
                />
                <span className="truncate">
                  {goal.title}
                  {spansYears ? ` ’${String(goal.year).slice(2)}` : ''}
                </span>
              </button>
            ))}
          </div>
        )}
      </form>

      <div className="flex-1 overflow-y-auto p-2">
        {unassignedTasks.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-6 px-2">
            미배정 태스크가 없습니다. 위에서 태스크를 추가하고 주간 캘린더로 드래그해 보세요.
          </p>
        ) : (
          <ul className="space-y-0.5" aria-label="미배정 태스크">
            {unassignedTasks.map((task) => (
              <li key={task.id}>
                <WeekTaskItem task={task} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </SidebarShell>
  );
}
