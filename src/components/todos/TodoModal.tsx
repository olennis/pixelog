import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { TodoForm } from './TodoForm';
import { TodoList } from './TodoList';
import { useUIStore } from '@/stores/uiStore';
import { parseDate, getMonthName } from '@/utils/date';

/** 날짜 칸의 기록 다이얼로그 */
export function TodoModal() {
  const isTodoModalOpen = useUIStore((s) => s.isTodoModalOpen);
  const closeTodoModal = useUIStore((s) => s.closeTodoModal);
  const selectedDate = useUIStore((s) => s.selectedDate);

  if (!selectedDate) return null;

  const { year, month, day } = parseDate(selectedDate);
  const dateTitle = `${year}년 ${getMonthName(month - 1)} ${day}일`;

  return (
    <Dialog open={isTodoModalOpen} onOpenChange={(open) => !open && closeTodoModal()}>
      <DialogContent
        className="sm:max-w-[450px]"
        onEscapeKeyDown={(e) => {
          // 기록 수정 중 Esc는 수정 취소로만 쓴다
          if ((document.activeElement as HTMLElement | null)?.closest('[data-editing="true"]')) e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>{dateTitle} 기록</DialogTitle>
          <DialogDescription>이 날 한 일을 남기면 칸이 채워지고 목표 진행률에 더해집니다.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <TodoForm key={selectedDate} date={selectedDate} />
          <div className="border-t border-border" />
          <TodoList date={selectedDate} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
