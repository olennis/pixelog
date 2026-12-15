import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { useUIStore, ZOOM_STEPS } from '@/stores/uiStore';
import { useDataStore } from '@/stores/dataStore';
import { getPalette } from '@/constants/colors';
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut, X } from 'lucide-react';
import { getWeekDates, parseDate, getMonthName } from '@/utils/date';

export function CalendarHeader() {
  const currentYear = useUIStore((s) => s.currentYear);
  const setCurrentYear = useUIStore((s) => s.setCurrentYear);
  const today = useUIStore((s) => s.today);
  const zoomLevel = useUIStore((s) => s.zoomLevel);
  const zoomIn = useUIStore((s) => s.zoomIn);
  const zoomOut = useUIStore((s) => s.zoomOut);
  const viewMode = useUIStore((s) => s.viewMode);
  const setViewMode = useUIStore((s) => s.setViewMode);
  const currentWeekStart = useUIStore((s) => s.currentWeekStart);
  const prevWeek = useUIStore((s) => s.prevWeek);
  const nextWeek = useUIStore((s) => s.nextWeek);
  const selectedGoalId = useUIStore((s) => s.selectedGoalId);
  const setSelectedGoal = useUIStore((s) => s.setSelectedGoal);
  const selectedGoal = useDataStore((s) => s.goals.find((g) => g.id === selectedGoalId));

  const thisYear = parseDate(today).year;
  const weekDates = getWeekDates(currentWeekStart);
  const startParsed = parseDate(weekDates[0]);
  const endParsed = parseDate(weekDates[6]);
  const crossesYear = startParsed.year !== endParsed.year;
  const weekLabel =
    startParsed.month === endParsed.month
      ? `${getMonthName(startParsed.month - 1)} ${startParsed.day} ~ ${endParsed.day}일`
      : `${crossesYear ? `${startParsed.year}년 ` : ''}${getMonthName(startParsed.month - 1)} ${startParsed.day}일 ~ ${crossesYear ? `${endParsed.year}년 ` : ''}${getMonthName(endParsed.month - 1)} ${endParsed.day}일`;

  return (
    <div className="flex items-center justify-between px-4 h-[60px] border-b border-border">
      <div className="flex items-center gap-3">
        {/* 연간/주간 토글 */}
        <div className="flex bg-muted rounded-full p-0.5" role="group" aria-label="보기 전환">
          {(['year', 'week'] as const).map((mode) => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              aria-pressed={viewMode === mode}
              className={cn(
                'text-xs px-3 py-1 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                viewMode === mode
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {mode === 'year' ? '연간' : '주간'}
            </button>
          ))}
        </div>

        {viewMode === 'year' ? (
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setCurrentYear(currentYear - 1)} aria-label={`${currentYear - 1}년으로`}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-lg font-bold px-1 tabular-nums" aria-live="polite">
              {currentYear}
            </span>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setCurrentYear(currentYear + 1)} aria-label={`${currentYear + 1}년으로`}>
              <ChevronRight className="h-4 w-4" />
            </Button>
            {currentYear !== thisYear && (
              <Button variant="link" size="sm" className="h-8 px-1 text-xs" onClick={() => setCurrentYear(thisYear)}>
                올해로
              </Button>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={prevWeek} aria-label="이전 주">
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm font-semibold px-1" aria-live="polite">{weekLabel}</span>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={nextWeek} aria-label="다음 주">
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        )}

        {viewMode === 'year' && selectedGoal && (
          <button
            onClick={() => setSelectedGoal(null)}
            className="inline-flex items-center gap-1.5 rounded-full border border-border px-2 py-0.5 text-xs hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={`${selectedGoal.title} 필터 해제`}
          >
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: getPalette(selectedGoal.color).fill }} />
            {selectedGoal.title}
            <X className="h-3 w-3" />
          </button>
        )}
      </div>

      {viewMode === 'year' && (
        <div className="flex items-center gap-1">
          <span className="hidden lg:inline text-[11px] text-muted-foreground mr-1">Ctrl/⌘ + 휠로 확대</span>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={zoomOut} disabled={zoomLevel <= ZOOM_STEPS[0]} aria-label="축소">
            <ZoomOut className="h-4 w-4" />
          </Button>
          <span className="text-xs text-muted-foreground w-12 text-center tabular-nums" aria-live="polite">
            {Math.round(zoomLevel * 100)}%
          </span>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={zoomIn} disabled={zoomLevel >= ZOOM_STEPS[ZOOM_STEPS.length - 1]} aria-label="확대">
            <ZoomIn className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
