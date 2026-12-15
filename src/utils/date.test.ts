import { describe, expect, it } from 'vitest';
import { addDaysWithinYear, addMonthsWithinYear, getDaysInMonth, getMonday, getWeekDates, todayString } from './date';
import { itemsThatFit, visibleSplit } from '@/components/calendar/DayCell';

describe('날짜', () => {
  it('윤년 2월', () => {
    expect(getDaysInMonth(2024, 1)).toBe(29);
    expect(getDaysInMonth(2026, 1)).toBe(28);
    expect(getDaysInMonth(2100, 1)).toBe(28);
    expect(getDaysInMonth(2000, 1)).toBe(29);
  });
  it('연말 주간 (2026-12-28 월 ~ 2027-01-03 일)', () => {
    expect(getMonday(new Date(2027, 0, 1))).toBe('2026-12-28');
    expect(getWeekDates('2026-12-28')).toEqual([
      '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03',
    ]);
  });
  it('그리드 키보드 이동은 연도 안에서만', () => {
    expect(addDaysWithinYear('2026-01-31', 1)).toBe('2026-02-01');
    expect(addDaysWithinYear('2026-12-31', 1)).toBe('2026-12-31');
    expect(addDaysWithinYear('2026-01-01', -1)).toBe('2026-01-01');
    expect(addMonthsWithinYear('2024-01-31', 1)).toBe('2024-02-29');
    expect(addMonthsWithinYear('2026-12-15', 1)).toBe('2026-12-15');
  });
  it('todayString은 로컬 날짜', () => {
    expect(todayString(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31');
  });
});

describe('셀 표시 항목 수', () => {
  it('행 높이에 맞춰 줄어들고 넘치면 +N', () => {
    expect(itemsThatFit(56)).toBe(2); // 768px 화면 근사
    expect(itemsThatFit(67)).toBe(3);
    expect(itemsThatFit(20)).toBe(0);
    expect(visibleSplit(5, 2)).toEqual({ shown: 1, rest: 4 });
    expect(visibleSplit(2, 2)).toEqual({ shown: 2, rest: 0 });
    expect(visibleSplit(3, 1)).toEqual({ shown: 0, rest: 3 });
  });
});
