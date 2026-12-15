import { describe, expect, it } from 'vitest';
import {
  buildExport,
  goalProgress,
  migrateV0,
  parseImport,
  progressByGoal,
  resolveGoalForDate,
} from './data';
import type { Goal, LogEntry } from '@/types';

/** 구버전(c53a302) localStorage 형태 그대로 */
const legacy = {
  goals: [
    { id: 'g1', title: '달리기', color: '#ff6b6b', targetValue: 1000, unit: 'km', currentValue: 7, year: 2026, createdAt: 'x' },
    { id: 'g2', title: '독서', color: '#ff8787', targetValue: 12, currentValue: 0, year: 2026, createdAt: 'x' }, // 코랄 → 빨강과 충돌
    { id: 'g3', title: '작년', color: '#a9e34b', currentValue: 0, year: 2025, createdAt: 'x' },
  ],
  todos: [
    { id: 't1', goalId: 'g1', date: '2026-03-01', content: '아침', value: 5, completed: false, createdAt: 'x' },
    { id: 't2', goalId: 'g1', date: '2026-03-02', content: '저녁', value: 3, completed: true, createdAt: 'x' },
    { id: 't3', goalId: 'g2', date: '2026-03-02', content: '책', completed: false, createdAt: 'x' },
    { id: 't4', goalId: 'g2', date: '2026-03-05', content: '주간에서', value: 1, completed: true, createdAt: 'x' },
    { id: 't5', goalId: 'g2', date: '2026-03-05', content: '주간에서', value: 1, completed: true, createdAt: 'x' },
    { id: 'bad', date: 'nope' },
  ],
  tasks: [
    { id: 'w1', content: '주간에서', date: '2026-03-05', goalId: 'g2', completed: true, createdAt: 'x' },
    { id: 'w2', content: '주간에서', date: '2026-03-05', goalId: 'g2', completed: true, createdAt: 'x' },
    { id: 'w3', content: '삭제된 목표', date: null, goalId: 'gone', completed: false, createdAt: 'x' },
  ],
};

describe('migrateV0', () => {
  const { data, report } = migrateV0(legacy);

  it('모든 유효 기록을 보존하고 completed 플래그를 버린다', () => {
    expect(data.logs.map((l) => l.id)).toEqual(['t1', 't2', 't3', 't4', 't5']);
    expect(data.logs.every((l) => !('completed' in l))).toBe(true);
    expect(report.formerlyIncompleteLogs).toBe(2);
    expect(report.skipped).toBe(1);
  });

  it('currentValue를 버리고 진행률은 기록 합으로 계산한다 (구버전 화면 합계와 동일)', () => {
    const g1 = data.goals.find((g) => g.id === 'g1')!;
    expect('currentValue' in g1).toBe(false);
    // 구버전 GoalItem: todoSum(완료 무관) = 5 + 3 = 8
    expect(goalProgress(g1, data.logs)).toBe(8);
  });

  it('12색 → 8색, 같은 연도 충돌은 가까운 빈 색으로', () => {
    const color = (id: string) => data.goals.find((g) => g.id === id)!.color;
    expect(color('g1')).toBe('red');
    expect(color('g2')).not.toBe('red');
    expect(color('g3')).toBe('green');
  });

  it('주간 태스크를 기존 기록에 1:1로 고정 연결하고, 삭제된 목표 연결은 끊는다', () => {
    const w1 = data.weekTasks.find((t) => t.id === 'w1')!;
    const w2 = data.weekTasks.find((t) => t.id === 'w2')!;
    expect(w1.linkedLogId).toBe('t4');
    expect(w2.linkedLogId).toBe('t5'); // 같은 내용이어도 서로 다른 기록
    const w3 = data.weekTasks.find((t) => t.id === 'w3')!;
    expect(w3.goalId).toBeNull();
    expect(report.detachedTasks).toBe(1);
  });
});

describe('goalProgress', () => {
  const logs: LogEntry[] = [
    { id: 'a', goalId: 'u', date: '2026-01-01', content: '', value: 2.5, createdAt: '' },
    { id: 'b', goalId: 'u', date: '2026-01-02', content: '', createdAt: '' },
    { id: 'c', goalId: 'n', date: '2026-01-02', content: '', value: 9, createdAt: '' },
    { id: 'd', goalId: 'n', date: '2026-01-03', content: '', createdAt: '' },
  ];
  it('단위 목표는 수치 합(수치 없는 기록 0), 단위 없는 목표는 기록 개수', () => {
    expect(goalProgress({ id: 'u', unit: 'km' }, logs)).toBe(2.5);
    expect(goalProgress({ id: 'n' }, logs)).toBe(2);
  });
  it('progressByGoal은 goalProgress와 같다', () => {
    const goals = [
      { id: 'u', unit: 'km', title: '', color: 'red', year: 2026, createdAt: '' },
      { id: 'n', title: '', color: 'blue', year: 2026, createdAt: '' },
    ] as Goal[];
    const m = progressByGoal(goals, logs);
    expect(m.get('u')).toBe(2.5);
    expect(m.get('n')).toBe(2);
  });
});

describe('resolveGoalForDate (연도 경계)', () => {
  const goals: Goal[] = [
    { id: 'old', title: '운동', color: 'red', year: 2026, createdAt: '' },
    { id: 'new', title: '운동', color: 'red', year: 2027, createdAt: '', carriedFromId: 'old' },
    { id: 'solo', title: '독서', color: 'blue', year: 2026, createdAt: '' },
  ];
  it('같은 연도면 그대로', () => {
    expect(resolveGoalForDate(goals, 'old', '2026-12-31')!.id).toBe('old');
  });
  it('1월 초 완료는 이어받은 올해 목표로', () => {
    expect(resolveGoalForDate(goals, 'old', '2027-01-02')!.id).toBe('new');
    expect(resolveGoalForDate(goals, 'new', '2026-12-30')!.id).toBe('old');
  });
  it('이어받은 목표가 없으면 원래 목표 유지', () => {
    expect(resolveGoalForDate(goals, 'solo', '2027-01-02')!.id).toBe('solo');
  });
  it('없는 목표는 null', () => {
    expect(resolveGoalForDate(goals, 'gone', '2027-01-02')).toBeNull();
  });
});

describe('내보내기 / 가져오기', () => {
  const { data } = migrateV0(legacy);
  it('왕복하면 동일', () => {
    const text = JSON.stringify(buildExport(data));
    const r = parseImport(text);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.data).toEqual(data);
  });
  it('잘못된 파일은 거부', () => {
    expect(parseImport('not json').ok).toBe(false);
    expect(parseImport(JSON.stringify({ app: 'other', data: {} })).ok).toBe(false);
    expect(parseImport(JSON.stringify({ app: 'pixelog', schemaVersion: 99, data: {} })).ok).toBe(false);
    const broken = buildExport(data);
    (broken.data.logs as unknown[]).push({ id: 'x' });
    expect(parseImport(JSON.stringify(broken)).ok).toBe(false);
  });
});
