import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GridHeader } from './GridHeader';
import { MonthRow } from './MonthRow';
import { itemsThatFit } from './DayCell';
import { useUIStore } from '@/stores/uiStore';
import { useDataStore } from '@/stores/dataStore';
import { useGridZoom } from '@/hooks/useGridZoom';
import type { LogEntry } from '@/types';
import { addDaysWithinYear, addMonthsWithinYear, getDaysInMonth, parseDate, formatDate } from '@/utils/date';

const MONTHS = Array.from({ length: 12 }, (_, i) => i);
const MONTH_LABEL_WIDTH = 60;

function nextDateForKey(key: string, date: string): string | null {
  const { year, month } = parseDate(date);
  switch (key) {
    case 'ArrowRight':
      return addDaysWithinYear(date, 1);
    case 'ArrowLeft':
      return addDaysWithinYear(date, -1);
    case 'ArrowDown':
      return addMonthsWithinYear(date, 1);
    case 'ArrowUp':
      return addMonthsWithinYear(date, -1);
    case 'Home':
      return formatDate(year, month, 1);
    case 'End':
      return formatDate(year, month, getDaysInMonth(year, month - 1));
    default:
      return null;
  }
}

export function YearGrid() {
  const currentYear = useUIStore((s) => s.currentYear);
  const selectedGoalId = useUIStore((s) => s.selectedGoalId);
  const today = useUIStore((s) => s.today);
  const openTodoModal = useUIStore((s) => s.openTodoModal);
  const goals = useDataStore((s) => s.goals);
  const logs = useDataStore((s) => s.logs);
  const { containerRef, containerWidth, cellWidth } = useGridZoom(31, MONTH_LABEL_WIDTH);

  // 행 높이 → 셀에 들어가는 항목 수
  const tbodyRef = useRef<HTMLTableSectionElement>(null);
  const [rowHeight, setRowHeight] = useState(0);
  useEffect(() => {
    const el = tbodyRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setRowHeight(el.clientHeight / 12));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const fit = itemsThatFit(rowHeight);

  // 목표는 연도와 무관하게 id로 찾는다 (연도 경계 기록이 회색이 되지 않게)
  const goalsById = useMemo(() => new Map(goals.map((g) => [g.id, g])), [goals]);

  const logsByDate = useMemo(() => {
    const prefix = `${currentYear}-`;
    const map = new Map<string, LogEntry[]>();
    for (const l of logs) {
      if (!l.date.startsWith(prefix)) continue;
      if (selectedGoalId && l.goalId !== selectedGoalId) continue;
      const list = map.get(l.date);
      if (list) list.push(l);
      else map.set(l.date, [l]);
    }
    return map;
  }, [logs, currentYear, selectedGoalId]);

  // 로빙 tabindex: 그리드 안에서 하나의 칸만 Tab 정지점
  const defaultActive = today.startsWith(`${currentYear}-`) ? today : `${currentYear}-01-01`;
  const [activeDate, setActiveDate] = useState(defaultActive);
  useEffect(() => setActiveDate(defaultActive), [defaultActive]);

  const focusPending = useRef(false);
  useEffect(() => {
    if (!focusPending.current) return;
    focusPending.current = false;
    containerRef.current?.querySelector<HTMLElement>(`[data-date="${activeDate}"]`)?.focus();
  }, [activeDate, containerRef]);

  const dateFromEvent = (e: React.SyntheticEvent) =>
    (e.target as HTMLElement).closest<HTMLElement>('[data-date]')?.dataset.date ?? null;

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      const date = dateFromEvent(e);
      if (!date) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openTodoModal(date);
        return;
      }
      const next = nextDateForKey(e.key, date);
      if (next === null) return;
      e.preventDefault();
      if (next !== date) {
        focusPending.current = true;
        setActiveDate(next);
      }
    },
    [openTodoModal]
  );

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      const date = dateFromEvent(e);
      if (!date) return;
      setActiveDate(date);
      openTodoModal(date);
    },
    [openTodoModal]
  );

  const handleFocus = useCallback((e: React.FocusEvent) => {
    const date = dateFromEvent(e);
    if (date) setActiveDate(date);
  }, []);

  const todayDay = today.startsWith(`${currentYear}-`) ? parseDate(today).day : null;

  return (
    <div ref={containerRef} className="year-grid-container h-full w-full overflow-x-auto overflow-y-hidden">
      <p id="year-grid-help" className="sr-only">
        방향키로 날짜를 이동하고 Enter로 그 날의 기록을 엽니다. 위아래는 같은 날짜의 이전·다음 달입니다.
      </p>
      <table
        role="grid"
        aria-label={`${currentYear}년 기록`}
        aria-describedby="year-grid-help"
        onKeyDown={handleKeyDown}
        onClick={handleClick}
        onFocus={handleFocus}
        className={`year-grid border-collapse h-full w-full table-fixed transition-opacity duration-150 ${containerWidth === 0 ? 'opacity-0' : 'opacity-100'}`}
        style={{ '--cell-width': `${cellWidth}px` } as React.CSSProperties}
      >
        <GridHeader todayDay={todayDay} />
        <tbody ref={tbodyRef}>
          {MONTHS.map((monthIndex) => (
            <MonthRow
              key={monthIndex}
              monthIndex={monthIndex}
              year={currentYear}
              logsByDate={logsByDate}
              goalsById={goalsById}
              today={today}
              activeDate={activeDate}
              fit={fit}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
