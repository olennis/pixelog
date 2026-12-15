import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useDataStore } from '@/stores/dataStore';
import { useUIStore } from '@/stores/uiStore';
import { getPalette, textColorFor } from '@/constants/colors';
import { yearOf } from '@/lib/data';
import { cn } from '@/lib/utils';
import { Plus } from 'lucide-react';

interface TodoFormProps {
  date: string;
}

export function TodoForm({ date }: TodoFormProps) {
  const addLog = useDataStore((s) => s.addLog);
  const goals = useDataStore((s) => s.goals);
  const theme = useUIStore((s) => s.theme);
  const closeTodoModal = useUIStore((s) => s.closeTodoModal);
  const openGoalModal = useUIStore((s) => s.openGoalModal);

  // 기록 날짜의 연도 목표만 (연도 경계 혼동 방지)
  const dateYear = yearOf(date);
  const yearGoals = useMemo(() => goals.filter((g) => g.year === dateYear), [goals, dateYear]);

  const [content, setContent] = useState('');
  const [value, setValue] = useState('');
  const [selectedGoalId, setSelectedGoalId] = useState(yearGoals[0]?.id ?? '');

  const selectedGoal = yearGoals.find((g) => g.id === selectedGoalId) ?? yearGoals[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || !selectedGoal) return;
    const numValue = value.trim() === '' ? undefined : Number(value);
    addLog({
      goalId: selectedGoal.id,
      date,
      content: content.trim(),
      value: numValue !== undefined && Number.isFinite(numValue) ? numValue : undefined,
    });
    setContent('');
    setValue('');
  };

  if (yearGoals.length === 0) {
    return (
      <div className="text-center py-4 space-y-3">
        <p className="text-sm text-muted-foreground">{dateYear}년 목표가 없습니다. 먼저 목표를 추가해주세요.</p>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            closeTodoModal();
            openGoalModal();
          }}
        >
          <Plus className="h-3 w-3 mr-1" />
          목표 추가
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label="목표 선택">
        {yearGoals.map((goal) => {
          const p = getPalette(goal.color);
          const selected = selectedGoal?.id === goal.id;
          return (
            <button
              key={goal.id}
              type="button"
              onClick={() => setSelectedGoalId(goal.id)}
              aria-pressed={selected}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-shadow',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                selected && 'ring-2 ring-foreground ring-offset-2 ring-offset-background'
              )}
              style={{
                // 18% 틴트 위 텍스트색은 4.5:1 이상 (colors.test.ts)
                backgroundColor: `${p.fill}2e`,
                color: textColorFor(goal.color, theme),
              }}
            >
              <span className="w-2 h-2 rounded-sm" style={{ backgroundColor: p.fill }} aria-hidden="true" />
              {goal.title}
            </button>
          );
        })}
      </div>

      <div className="flex gap-2">
        {selectedGoal?.unit && (
          <Input
            type="number"
            step="any"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={selectedGoal.unit}
            aria-label={`수치 (${selectedGoal.unit})`}
            className="w-24"
          />
        )}
        <Input
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="한 일 (예: 아침 달리기)"
          aria-label="한 일"
          className="flex-1"
          autoFocus
        />
        <Button type="submit" size="icon" disabled={!content.trim()} aria-label="기록 추가">
          <Plus className="h-4 w-4" />
        </Button>
      </div>
    </form>
  );
}
