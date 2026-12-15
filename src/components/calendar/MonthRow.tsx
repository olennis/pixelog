import { memo } from 'react';
import { DayCell } from './DayCell';
import { getDaysInMonth, formatDate, getMonthName } from '@/utils/date';
import type { Goal, LogEntry } from '@/types';
import { cn } from '@/lib/utils';

interface MonthRowProps {
  monthIndex: number;
  year: number;
  logsByDate: Map<string, LogEntry[]>;
  goalsById: Map<string, Goal>;
  today: string;
  activeDate: string;
  fit: number;
}

const DAYS = Array.from({ length: 31 }, (_, i) => i + 1);
const NO_LOGS: LogEntry[] = [];

export const MonthRow = memo(function MonthRow({
  monthIndex,
  year,
  logsByDate,
  goalsById,
  today,
  activeDate,
  fit,
}: MonthRowProps) {
  const daysInMonth = getDaysInMonth(year, monthIndex);
  const monthName = getMonthName(monthIndex);
  const isTodayMonth = today.startsWith(`${formatDate(year, monthIndex + 1, 1).slice(0, 7)}-`);

  return (
    <tr className="border-b border-border/60" role="row">
      <th
        scope="row"
        role="rowheader"
        className={cn(
          'sticky left-0 z-10 bg-background min-w-[60px] max-w-[60px] w-[60px] px-1 py-0 text-xs border-r border-border align-middle whitespace-nowrap text-center',
          isTodayMonth ? 'text-primary font-bold' : 'font-medium'
        )}
      >
        {monthName}
      </th>

      {DAYS.map((day) => {
        if (day > daysInMonth) {
          return (
            <DayCell
              key={day}
              date={null}
              label=""
              logs={NO_LOGS}
              goalsById={goalsById}
              isToday={false}
              isActive={false}
              fit={fit}
            />
          );
        }
        const dateStr = formatDate(year, monthIndex + 1, day);
        return (
          <DayCell
            key={day}
            date={dateStr}
            label={`${monthName} ${day}일`}
            logs={logsByDate.get(dateStr) ?? NO_LOGS}
            goalsById={goalsById}
            isToday={dateStr === today}
            isActive={dateStr === activeDate}
            fit={fit}
          />
        );
      })}
    </tr>
  );
});
