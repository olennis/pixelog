import { useMemo } from 'react';
import { GoalItem } from './GoalItem';
import { useDataStore } from '@/stores/dataStore';
import { useUIStore } from '@/stores/uiStore';
import { progressByGoal } from '@/lib/data';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';

export function GoalList() {
  const goals = useDataStore((s) => s.goals);
  const logs = useDataStore((s) => s.logs);
  const currentYear = useUIStore((s) => s.currentYear);
  const openGoalModal = useUIStore((s) => s.openGoalModal);
  const openCarryOver = useUIStore((s) => s.openCarryOver);

  const yearGoals = useMemo(() => goals.filter((g) => g.year === currentYear), [goals, currentYear]);
  const hasPrevYearGoals = useMemo(() => goals.some((g) => g.year === currentYear - 1), [goals, currentYear]);
  const progress = useMemo(() => progressByGoal(yearGoals, logs), [yearGoals, logs]);

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex items-center justify-between px-3 h-[60px] border-b border-border flex-shrink-0">
        <h2 className="text-sm font-semibold">{currentYear} 목표</h2>
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openGoalModal()} aria-label="목표 추가">
          <Plus className="h-4 w-4" />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {yearGoals.length === 0 ? (
          <div className="text-center py-8 space-y-3">
            <p className="text-xs text-muted-foreground">아직 목표가 없습니다</p>
            <Button variant="outline" size="sm" onClick={() => openGoalModal()} className="text-xs">
              <Plus className="h-3 w-3 mr-1" />
              목표 추가
            </Button>
            {hasPrevYearGoals && (
              <div>
                <Button variant="link" size="sm" className="text-xs" onClick={() => openCarryOver(currentYear)}>
                  {currentYear - 1}년 목표 이어가기
                </Button>
              </div>
            )}
          </div>
        ) : (
          <ul className="space-y-1">
            {yearGoals.map((goal) => (
              <li key={goal.id}>
                <GoalItem goal={goal} progress={progress.get(goal.id) ?? 0} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
