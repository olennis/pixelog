import { useMemo } from 'react';
import { TodoItem } from './TodoItem';
import { useDataStore } from '@/stores/dataStore';

interface TodoListProps {
  date: string;
}

export function TodoList({ date }: TodoListProps) {
  const logs = useDataStore((s) => s.logs);
  const dateLogs = useMemo(() => logs.filter((l) => l.date === date), [logs, date]);

  if (dateLogs.length === 0) {
    return <div className="text-center py-6 text-sm text-muted-foreground">아직 기록이 없습니다</div>;
  }

  return (
    <ul className="space-y-1" aria-label="이 날의 기록">
      {dateLogs.map((log) => (
        <li key={log.id}>
          <TodoItem log={log} />
        </li>
      ))}
    </ul>
  );
}
