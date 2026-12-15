import { describe, expect, it } from 'vitest';
import { createDataStore, DATA_KEY, LEGACY_KEYS, memoryStorage, useStorageStatus } from './dataStore';
import { goalProgress } from '@/lib/data';

const legacyValue = (state: object) => JSON.stringify({ state, version: 0 });

describe('구버전 키 → 통합 키 마이그레이션', () => {
  it('구버전 3개 키를 읽어 v1으로 저장하고, 원본 키는 남긴다', () => {
    const ls = memoryStorage();
    ls.setItem(LEGACY_KEYS.goals, legacyValue({ goals: [{ id: 'g', title: '달리기', color: '#4dabf7', unit: 'km', currentValue: 3, year: 2026 }] }));
    ls.setItem(LEGACY_KEYS.todos, legacyValue({ todos: [{ id: 't', goalId: 'g', date: '2026-02-29', content: 'x', value: 3, completed: false }] }));
    ls.setItem(LEGACY_KEYS.tasks, legacyValue({ tasks: [] }));

    const { store } = createDataStore(ls);
    const s = store.getState();
    expect(s.goals[0].color).toBe('blue');
    expect(s.logs).toHaveLength(1);
    expect(goalProgress(s.goals[0], s.logs)).toBe(3);

    const saved = JSON.parse(ls.getItem(DATA_KEY)!);
    expect(saved.version).toBe(1);
    expect(saved.state.logs).toHaveLength(1);
    expect(ls.getItem(LEGACY_KEYS.todos)).not.toBeNull();

    // 두 번째 로드는 통합 키만 읽는다 (중복 마이그레이션 없음)
    const again = createDataStore(ls).store.getState();
    expect(again.logs).toHaveLength(1);
  });

  it('손상된 통합 키는 백업 후 빈 상태로 시작한다', () => {
    const ls = memoryStorage();
    ls.setItem(DATA_KEY, '{broken');
    const { store } = createDataStore(ls);
    expect(store.getState().logs).toEqual([]);
    const backups = Array.from({ length: ls.length }, (_, i) => ls.key(i)!).filter((k) => k.startsWith('pixelog-backup-corrupt'));
    expect(backups).toHaveLength(1);
    expect(ls.getItem(backups[0])).toBe('{broken');
    expect(useStorageStatus.getState().error).not.toBeNull();
    useStorageStatus.getState().setError(null);
  });
});

describe('멀티탭', () => {
  it('오래된 탭이 저장해도 다른 탭의 기록을 덮어쓰지 않는다 (storage 이벤트 없이도)', () => {
    const ls = memoryStorage();
    const tabA = createDataStore(ls).store;
    const goalId = tabA.getState().addGoal({ title: '운동', color: 'red', year: 2026 });

    const tabB = createDataStore(ls).store; // 나중에 연 탭
    tabB.getState().addLog({ goalId, date: '2026-05-01', content: 'B에서 기록' });
    tabB.getState().addLog({ goalId, date: '2026-05-02', content: 'B에서 기록2' });

    // A는 B의 변경을 모르는 상태에서 기록 추가
    expect(tabA.getState().logs).toHaveLength(0);
    tabA.getState().addLog({ goalId, date: '2026-05-03', content: 'A에서 기록' });

    const saved = JSON.parse(ls.getItem(DATA_KEY)!).state;
    expect(saved.logs.map((l: { content: string }) => l.content).sort()).toEqual(['A에서 기록', 'B에서 기록', 'B에서 기록2']);
    expect(tabA.getState().logs).toHaveLength(3);
  });

  it('용량 초과 시 오류를 알리고 예외를 던지지 않는다', () => {
    const ls = memoryStorage();
    const { store } = createDataStore(ls);
    const full: Storage = { ...ls, getItem: ls.getItem, setItem: () => { throw new Error('QuotaExceededError'); } } as Storage;
    const { store: s2 } = createDataStore(full);
    expect(() => s2.getState().addGoal({ title: 'x', color: 'red', year: 2026 })).not.toThrow();
    expect(useStorageStatus.getState().error).toMatch(/저장 공간/);
    useStorageStatus.getState().setError(null);
    void store;
  });
});

describe('주간 ↔ 연간 동기화 (linkedLogId)', () => {
  const setup = () => {
    const { store } = createDataStore(memoryStorage());
    const s = store.getState();
    const goalId = s.addGoal({ title: '독서', color: 'blue', year: 2026 });
    s.addWeekTask('같은 내용', goalId);
    s.addWeekTask('같은 내용', goalId);
    const [t1, t2] = store.getState().weekTasks;
    s.moveWeekTask(t1.id, '2026-03-02');
    s.moveWeekTask(t2.id, '2026-03-02');
    return { store, goalId, t1: t1.id, t2: t2.id };
  };

  it('같은 내용의 두 태스크라도 각자 자기 기록만 지운다', () => {
    const { store, t1, t2 } = setup();
    store.getState().toggleWeekTask(t1);
    store.getState().toggleWeekTask(t2);
    expect(store.getState().logs).toHaveLength(2);
    const log2 = store.getState().weekTasks.find((t) => t.id === t2)!.linkedLogId;
    store.getState().toggleWeekTask(t1); // t1 완료 해제
    expect(store.getState().logs.map((l) => l.id)).toEqual([log2]);
  });

  it('완료한 태스크를 다른 날로 옮기면 기록도 따라가고, 해제하면 기록을 거둔다 (고아 없음)', () => {
    const { store, t1 } = setup();
    store.getState().toggleWeekTask(t1);
    store.getState().moveWeekTask(t1, '2026-03-04');
    expect(store.getState().logs[0].date).toBe('2026-03-04');
    store.getState().moveWeekTask(t1, null);
    expect(store.getState().logs).toHaveLength(0);
    expect(store.getState().weekTasks.find((t) => t.id === t1)!.completed).toBe(false);
  });

  it('완료로 생긴 기록은 수치가 비어 있다 (단위 목표에 임의의 1이 더해지지 않음)', () => {
    const { store, t1 } = setup();
    store.getState().toggleWeekTask(t1);
    expect(store.getState().logs[0].value).toBeUndefined();
  });

  it('연간에서 기록을 지우면 태스크는 완료 해제, 실행 취소하면 다시 연결', () => {
    const { store, t1 } = setup();
    store.getState().toggleWeekTask(t1);
    const logId = store.getState().logs[0].id;
    const snap = store.getState().deleteLog(logId)!;
    expect(store.getState().weekTasks.find((t) => t.id === t1)).toMatchObject({ completed: false, linkedLogId: null });
    store.getState().restoreLog(snap);
    expect(store.getState().weekTasks.find((t) => t.id === t1)).toMatchObject({ completed: true, linkedLogId: logId });
  });

  it('목표 삭제 시 주간 태스크의 목표 연결도 끊는다', () => {
    const { store, goalId, t1 } = setup();
    store.getState().toggleWeekTask(t1);
    store.getState().deleteGoal(goalId);
    expect(store.getState().logs).toHaveLength(0);
    expect(store.getState().weekTasks.every((t) => t.goalId === null && t.linkedLogId === null)).toBe(true);
  });

  it('연말 주간: 2026 목표 태스크를 2027-01-02에 완료하면 이어받은 2027 목표로 기록', () => {
    const { store } = createDataStore(memoryStorage());
    const s = store.getState();
    const oldId = s.addGoal({ title: '운동', color: 'red', year: 2026 });
    s.addWeekTask('달리기', oldId);
    const task = store.getState().weekTasks[0];
    s.moveWeekTask(task.id, '2027-01-02');
    s.carryOverGoals([oldId], 2027);
    const newGoal = store.getState().goals.find((g) => g.year === 2027)!;
    s.toggleWeekTask(task.id);
    expect(store.getState().logs[0].goalId).toBe(newGoal.id);
    expect(store.getState().handledNewYears).toContain(2027);
    // 이어가기는 멱등
    s.carryOverGoals([oldId], 2027);
    expect(store.getState().goals.filter((g) => g.year === 2027)).toHaveLength(1);
  });
});
