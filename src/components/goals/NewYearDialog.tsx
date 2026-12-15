import { useEffect, useMemo, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useDataStore } from '@/stores/dataStore';
import { useUIStore } from '@/stores/uiStore';
import { getPalette } from '@/constants/colors';
import { yearOf } from '@/lib/data';

/**
 * 새해 첫 진입 시 "작년 목표 이어가기".
 * 자동 표시 조건: 올해 목표 0개 + 작년 목표 ≥1개 + 올해 아직 처리(이어가기/건너뛰기) 안 함.
 * 빈 목표 목록의 "작년 목표 이어가기" 링크로 다시 열 수 있다.
 */
export function NewYearDialog() {
  const today = useUIStore((s) => s.today);
  const carryOverYear = useUIStore((s) => s.carryOverYear);
  const snoozed = useUIStore((s) => s.newYearPromptSnoozed);
  const closeCarryOver = useUIStore((s) => s.closeCarryOver);
  const snooze = useUIStore((s) => s.snoozeNewYearPrompt);
  const setCurrentYear = useUIStore((s) => s.setCurrentYear);
  const goals = useDataStore((s) => s.goals);
  const handledNewYears = useDataStore((s) => s.handledNewYears);
  const carryOverGoals = useDataStore((s) => s.carryOverGoals);
  const markNewYearHandled = useDataStore((s) => s.markNewYearHandled);

  const thisYear = yearOf(today);
  const autoOpen =
    !snoozed &&
    !handledNewYears.includes(thisYear) &&
    !goals.some((g) => g.year === thisYear) &&
    goals.some((g) => g.year === thisYear - 1);
  const targetYear = carryOverYear ?? (autoOpen ? thisYear : null);
  const prevGoals = useMemo(
    () => (targetYear === null ? [] : goals.filter((g) => g.year === targetYear - 1)),
    [goals, targetYear]
  );
  const open = targetYear !== null && prevGoals.length > 0;

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const prevIds = prevGoals.map((g) => g.id).join(',');
  useEffect(() => {
    if (open) setSelected(new Set(prevGoals.map((g) => g.id)));
    // 대상 목록이 바뀔 때만 초기화 (기본: 전부 선택)
  }, [open, prevIds]);

  if (!open || targetYear === null) return null;

  const toggle = (id: string) =>
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const handleContinue = () => {
    carryOverGoals(
      prevGoals.filter((g) => selected.has(g.id)).map((g) => g.id),
      targetYear
    );
    closeCarryOver();
    setCurrentYear(targetYear);
  };

  const handleSkip = () => {
    markNewYearHandled(targetYear);
    closeCarryOver();
  };

  const handleViewLastYear = () => {
    snooze();
    setCurrentYear(targetYear - 1);
  };

  return (
    <Dialog open onOpenChange={(o) => !o && snooze()}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle>{targetYear}년 목표 이어가기</DialogTitle>
          <DialogDescription>
            {targetYear - 1}년 목표 중 올해도 이어갈 목표를 고르세요. 진행률은 0부터 시작하고, 작년 기록은{' '}
            {targetYear - 1}년 화면에 그대로 남습니다.
          </DialogDescription>
        </DialogHeader>

        <fieldset className="space-y-1 max-h-[40vh] overflow-y-auto">
          <legend className="sr-only">이어갈 목표</legend>
          {prevGoals.map((g) => (
            <label
              key={g.id}
              className="flex items-center gap-3 p-2 rounded-md hover:bg-muted/50 cursor-pointer focus-within:bg-muted/50"
            >
              <input
                type="checkbox"
                checked={selected.has(g.id)}
                onChange={() => toggle(g.id)}
                className="w-4 h-4 accent-[hsl(var(--primary))]"
              />
              <span className="w-3 h-3 rounded-sm" style={{ backgroundColor: getPalette(g.color).fill }} aria-hidden="true" />
              <span className="text-sm flex-1 truncate">{g.title}</span>
              {g.targetValue ? (
                <span className="text-xs text-muted-foreground tabular-nums">
                  {g.targetValue}
                  {g.unit ?? '회'}
                </span>
              ) : null}
            </label>
          ))}
        </fieldset>

        <DialogFooter className="gap-2 sm:items-center">
          <Button variant="link" size="sm" className="sm:mr-auto px-0" onClick={handleViewLastYear}>
            {targetYear - 1}년 기록 보기
          </Button>
          <Button variant="outline" onClick={handleSkip}>
            건너뛰기
          </Button>
          <Button onClick={handleContinue} disabled={selected.size === 0}>
            {selected.size}개 이어가기
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
