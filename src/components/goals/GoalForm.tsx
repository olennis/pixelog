import { useState, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { ColorPicker } from './ColorPicker';
import { useDataStore } from '@/stores/dataStore';
import { useUIStore } from '@/stores/uiStore';
import { DEFAULT_COLOR, PALETTE_KEYS, type PaletteKey } from '@/constants/colors';
import { Trash2 } from 'lucide-react';

export function GoalForm() {
  const isGoalModalOpen = useUIStore((s) => s.isGoalModalOpen);
  const closeGoalModal = useUIStore((s) => s.closeGoalModal);
  const editingGoalId = useUIStore((s) => s.editingGoalId);
  const currentYear = useUIStore((s) => s.currentYear);
  const goals = useDataStore((s) => s.goals);
  const logs = useDataStore((s) => s.logs);
  const addGoal = useDataStore((s) => s.addGoal);
  const updateGoal = useDataStore((s) => s.updateGoal);
  const deleteGoal = useDataStore((s) => s.deleteGoal);

  const editingGoal = editingGoalId ? goals.find((g) => g.id === editingGoalId) : undefined;
  const year = editingGoal?.year ?? currentYear;

  const usedColors = useMemo(
    () => new Set(goals.filter((g) => g.year === year && g.id !== editingGoal?.id).map((g) => g.color)),
    [goals, year, editingGoal?.id]
  );

  const [title, setTitle] = useState('');
  const [color, setColor] = useState<PaletteKey>(DEFAULT_COLOR);
  const [targetValue, setTargetValue] = useState('');
  const [unit, setUnit] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    if (!isGoalModalOpen) return;
    if (editingGoal) {
      setTitle(editingGoal.title);
      setColor(editingGoal.color);
      setTargetValue(editingGoal.targetValue?.toString() ?? '');
      setUnit(editingGoal.unit ?? '');
    } else {
      setTitle('');
      setColor(PALETTE_KEYS.find((k) => !usedColors.has(k)) ?? DEFAULT_COLOR);
      setTargetValue('');
      setUnit('');
    }
    // 열릴 때 한 번만 초기화
  }, [isGoalModalOpen, editingGoal?.id]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const target = Number(targetValue);
    const goalData = {
      title: title.trim(),
      color,
      targetValue: targetValue && Number.isFinite(target) && target > 0 ? target : undefined,
      unit: unit.trim() || undefined,
    };
    if (editingGoal) updateGoal(editingGoal.id, goalData);
    else addGoal({ ...goalData, year });
    closeGoalModal();
  };

  const linkedLogCount = editingGoal ? logs.filter((l) => l.goalId === editingGoal.id).length : 0;

  return (
    <>
      <Dialog open={isGoalModalOpen} onOpenChange={(open) => !open && closeGoalModal()}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>{editingGoal ? '목표 수정' : `${year}년 새 목표`}</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="goal-title" className="text-sm font-medium">목표</label>
              <Input
                id="goal-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="예: 1000km 달리기"
                autoFocus
              />
            </div>

            <div className="space-y-2">
              <span id="goal-color-label" className="text-sm font-medium">색상</span>
              <ColorPicker value={color} onChange={setColor} usedColors={usedColors} labelledBy="goal-color-label" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <label htmlFor="goal-target" className="text-sm font-medium">목표 수치 (선택)</label>
                <Input
                  id="goal-target"
                  type="number"
                  min="0"
                  step="any"
                  value={targetValue}
                  onChange={(e) => setTargetValue(e.target.value)}
                  placeholder="예: 1000"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="goal-unit" className="text-sm font-medium">단위 (선택)</label>
                <Input id="goal-unit" value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="예: km" />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              단위가 있으면 기록 수치의 합, 없으면 기록 횟수가 진행률이 됩니다.
            </p>

            <DialogFooter className="gap-2">
              {editingGoal && (
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => setShowDeleteConfirm(true)}
                  className="mr-auto"
                >
                  <Trash2 className="w-4 h-4 mr-1" />
                  삭제
                </Button>
              )}
              <Button type="button" variant="outline" onClick={closeGoalModal}>
                취소
              </Button>
              <Button type="submit" disabled={!title.trim()}>
                {editingGoal ? '수정' : '추가'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={showDeleteConfirm}
        onOpenChange={setShowDeleteConfirm}
        title="목표 삭제"
        description={`이 목표와 기록 ${linkedLogCount}개가 함께 삭제됩니다. 연결된 주간 태스크는 남고 목표 연결만 해제됩니다. 삭제 전에 백업 내보내기를 권장합니다.`}
        confirmLabel="삭제"
        cancelLabel="취소"
        onConfirm={() => {
          if (editingGoal) {
            deleteGoal(editingGoal.id);
            closeGoalModal();
          }
        }}
        variant="destructive"
      />
    </>
  );
}
