import { cn } from '@/lib/utils';

const DAYS = Array.from({ length: 31 }, (_, i) => i + 1);

export function GridHeader({ todayDay }: { todayDay: number | null }) {
  return (
    <thead className="sticky top-0 z-20 bg-background">
      <tr className="border-b border-border" role="row">
        <th className="sticky left-0 z-30 bg-background min-w-[60px] max-w-[60px] w-[60px] p-2 border-r border-border">
          <span className="sr-only">월</span>
        </th>
        {DAYS.map((day) => (
          <th
            key={day}
            scope="col"
            role="columnheader"
            className={cn(
              'p-2 text-center text-xs tabular-nums border-r border-border/30',
              day === todayDay ? 'text-primary font-bold' : 'font-medium text-muted-foreground'
            )}
            style={{ minWidth: 'var(--cell-width)', maxWidth: 'var(--cell-width)' }}
          >
            {day}
          </th>
        ))}
      </tr>
    </thead>
  );
}
