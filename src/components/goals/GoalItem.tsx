import { cn } from '@/lib/utils';
import { GoalProgress } from './GoalProgress';
import type { Goal } from '@/types';
import { useUIStore } from '@/stores/uiStore';
import { getPalette } from '@/constants/colors';
import { Pencil } from 'lucide-react';

interface GoalItemProps {
  goal: Goal;
  progress: number;
}

export function GoalItem({ goal, progress }: GoalItemProps) {
  const selectedGoalId = useUIStore((s) => s.selectedGoalId);
  const setSelectedGoal = useUIStore((s) => s.setSelectedGoal);
  const openGoalModal = useUIStore((s) => s.openGoalModal);
  const isSelected = selectedGoalId === goal.id;
  const fill = getPalette(goal.color).fill;

  return (
    <div
      className={cn(
        'group relative rounded-lg transition-colors hover:bg-muted/50 focus-within:bg-muted/50',
        isSelected && 'bg-muted ring-1 ring-primary/50'
      )}
    >
      {/* 행 전체 = 그리드 필터 토글 */}
      <button
        type="button"
        onClick={() => setSelectedGoal(isSelected ? null : goal.id)}
        aria-pressed={isSelected}
        aria-label={`${goal.title} 기록만 보기`}
        className="w-full text-left p-2.5 pr-9 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="flex items-center gap-2 mb-2">
          <span className="w-3 h-3 rounded-sm flex-shrink-0" style={{ backgroundColor: fill }} aria-hidden="true" />
          <span className="text-sm font-medium truncate flex-1">{goal.title}</span>
        </span>
        <GoalProgress current={progress} target={goal.targetValue} unit={goal.unit} color={fill} />
      </button>
      <button
        type="button"
        onClick={() => openGoalModal(goal.id)}
        aria-label={`${goal.title} 수정 또는 삭제`}
        title="수정 / 삭제"
        className="absolute right-1.5 top-1.5 p-1.5 rounded opacity-40 group-hover:opacity-100 focus-visible:opacity-100 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-opacity"
      >
        <Pencil className="w-3.5 h-3.5 text-muted-foreground" />
      </button>
    </div>
  );
}
