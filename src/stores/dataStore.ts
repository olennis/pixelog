import { create, type StoreApi, type UseBoundStore } from 'zustand';
import { persist, type PersistStorage, type StorageValue } from 'zustand/middleware';
import type { AppData, Goal, LogEntry, WeekTask } from '@/types';
import type { PaletteKey } from '@/constants/colors';
import { generateId } from '@/utils/date';
import {
  coerceAppData,
  EMPTY_DATA,
  migratePersisted,
  resolveGoalForDate,
  SCHEMA_VERSION,
  type LegacyState,
} from '@/lib/data';

/** 통합 저장 키 (v1). 구버전 키는 마이그레이션 후에도 지우지 않고 백업으로 남긴다. */
export const DATA_KEY = 'pixelog-data';
export const LEGACY_KEYS = {
  goals: 'yearly-todo-goals',
  todos: 'yearly-todo-todos',
  tasks: 'pixelog-week-tasks',
} as const;
export const BACKUP_PREFIX = 'pixelog-backup-';

// ---------------------------------------------------------------------------
// 저장 상태(오류) — 영속 스토어와 분리해 저장 실패가 저장을 다시 부르는 루프를 막는다.
// ---------------------------------------------------------------------------

interface StorageStatus {
  error: string | null;
  setError: (msg: string | null) => void;
}

export const useStorageStatus = create<StorageStatus>((set) => ({
  error: null,
  setError: (msg) => set({ error: msg }),
}));

// ---------------------------------------------------------------------------
// localStorage 어댑터: 구버전 키 읽기, 손상 백업, 용량 초과 처리, 최신성 비교
// ---------------------------------------------------------------------------

export interface SyncedStorage extends PersistStorage<AppData> {
  /** 다른 탭이 이 탭이 마지막으로 읽거나 쓴 뒤에 값을 바꿨는지 */
  isStale: () => boolean;
  lastRaw: () => string | null;
}

function backup(ls: Storage, tag: string, raw: string) {
  try {
    ls.setItem(`${BACKUP_PREFIX}${tag}-${Date.now()}`, raw);
  } catch {
    /* 백업도 실패하면 원본 키를 덮어쓰기 전이므로 그대로 둔다 */
  }
}

function readLegacy(ls: Storage): LegacyState | null {
  let found = false;
  const out: LegacyState = {};
  const read = (key: string, field: 'goals' | 'todos' | 'tasks') => {
    const raw = ls.getItem(key);
    if (raw === null) return;
    found = true;
    try {
      const parsed = JSON.parse(raw);
      out[field] = parsed?.state?.[field];
    } catch {
      useStorageStatus.getState().setError(`구버전 데이터(${key})를 읽지 못했습니다. 원본 키는 그대로 남아 있습니다.`);
    }
  };
  read(LEGACY_KEYS.goals, 'goals');
  read(LEGACY_KEYS.todos, 'todos');
  read(LEGACY_KEYS.tasks, 'tasks');
  return found ? out : null;
}

export function createSyncedStorage(ls: Storage): SyncedStorage {
  let lastRaw: string | null = null;
  return {
    getItem: (name) => {
      const raw = ls.getItem(name);
      lastRaw = raw;
      if (raw !== null) {
        try {
          return JSON.parse(raw) as StorageValue<AppData>;
        } catch {
          backup(ls, 'corrupt', raw);
          useStorageStatus
            .getState()
            .setError('저장된 데이터가 손상되어 읽지 못했습니다. 원본은 백업 키(pixelog-backup-corrupt-*)에 보관했습니다.');
          return null;
        }
      }
      const legacy = readLegacy(ls);
      // version 0 → persist가 migrate(state, 0)를 호출한다
      return legacy ? ({ state: legacy, version: 0 } as unknown as StorageValue<AppData>) : null;
    },
    setItem: (name, value) => {
      const raw = JSON.stringify(value);
      try {
        ls.setItem(name, raw);
        lastRaw = raw;
      } catch {
        useStorageStatus
          .getState()
          .setError('저장 공간이 부족해 마지막 변경을 저장하지 못했습니다. 내보내기로 백업한 뒤 오래된 기록을 정리하세요.');
      }
    },
    removeItem: (name) => ls.removeItem(name),
    isStale: () => ls.getItem(DATA_KEY) !== lastRaw,
    lastRaw: () => lastRaw,
  };
}

// ---------------------------------------------------------------------------
// 스토어
// ---------------------------------------------------------------------------

export interface GoalInput {
  title: string;
  color: PaletteKey;
  targetValue?: number;
  unit?: string;
  year: number;
}

export interface LogInput {
  goalId: string;
  date: string;
  content: string;
  value?: number;
}

export interface DeletedLog {
  log: LogEntry;
  taskIds: string[];
}

export interface DeletedTask {
  task: WeekTask;
  log: LogEntry | null;
}

interface Actions {
  addGoal: (input: GoalInput) => string;
  updateGoal: (id: string, patch: Partial<Pick<Goal, 'title' | 'color' | 'targetValue' | 'unit'>>) => void;
  deleteGoal: (id: string) => void;
  carryOverGoals: (goalIds: string[], year: number) => void;
  markNewYearHandled: (year: number) => void;

  addLog: (input: LogInput) => string;
  updateLog: (id: string, patch: { content?: string; value?: number | null }) => void;
  deleteLog: (id: string) => DeletedLog | null;
  restoreLog: (snapshot: DeletedLog) => void;

  addWeekTask: (content: string, goalId: string | null) => void;
  toggleWeekTask: (id: string) => void;
  moveWeekTask: (id: string, date: string | null) => void;
  deleteWeekTask: (id: string) => DeletedTask | null;
  restoreWeekTask: (snapshot: DeletedTask) => void;

  replaceAll: (data: AppData) => void;
}

export type DataState = AppData & Actions;
export type DataStore = UseBoundStore<StoreApi<DataState>> & {
  persist: { rehydrate: () => Promise<void> | void };
};

const nowIso = () => new Date().toISOString();

export function createDataStore(ls: Storage): { store: DataStore; storage: SyncedStorage } {
  const storage = createSyncedStorage(ls);

  const store = create<DataState>()(
    persist(
      (set, _get, api) => {
        /**
         * 멀티탭 안전장치: 변경 직전에 다른 탭이 저장한 최신 값을 먼저 읽어 들인다.
         * (storage 이벤트를 놓쳤거나 아직 도착하지 않은 경우에도 덮어쓰지 않도록)
         */
        const mutate = (fn: (d: DataState) => Partial<AppData>) => {
          if (storage.isStale()) {
            void (api as unknown as DataStore).persist.rehydrate();
          }
          set((s) => fn(s));
        };

        return {
          ...EMPTY_DATA,

          addGoal: (input) => {
            const id = generateId();
            mutate((s) => ({
              goals: [
                ...s.goals,
                {
                  id,
                  title: input.title,
                  color: input.color,
                  targetValue: input.targetValue,
                  unit: input.unit,
                  year: input.year,
                  createdAt: nowIso(),
                },
              ],
            }));
            return id;
          },

          updateGoal: (id, patch) =>
            mutate((s) => ({ goals: s.goals.map((g) => (g.id === id ? { ...g, ...patch } : g)) })),

          deleteGoal: (id) =>
            mutate((s) => {
              const removedLogIds = new Set(s.logs.filter((l) => l.goalId === id).map((l) => l.id));
              return {
                goals: s.goals.filter((g) => g.id !== id),
                logs: s.logs.filter((l) => l.goalId !== id),
                weekTasks: s.weekTasks.map((t) =>
                  t.goalId === id || (t.linkedLogId && removedLogIds.has(t.linkedLogId))
                    ? {
                        ...t,
                        goalId: t.goalId === id ? null : t.goalId,
                        linkedLogId: t.linkedLogId && removedLogIds.has(t.linkedLogId) ? null : t.linkedLogId,
                      }
                    : t
                ),
              };
            }),

          carryOverGoals: (goalIds, year) =>
            mutate((s) => {
              const already = new Set(
                s.goals.filter((g) => g.year === year && g.carriedFromId).map((g) => g.carriedFromId!)
              );
              const created: Goal[] = s.goals
                .filter((g) => goalIds.includes(g.id) && g.year !== year && !already.has(g.id))
                .map((g) => ({
                  id: generateId(),
                  title: g.title,
                  color: g.color,
                  targetValue: g.targetValue,
                  unit: g.unit,
                  year,
                  createdAt: nowIso(),
                  carriedFromId: g.id,
                }));
              return {
                goals: [...s.goals, ...created],
                handledNewYears: s.handledNewYears.includes(year)
                  ? s.handledNewYears
                  : [...s.handledNewYears, year],
              };
            }),

          markNewYearHandled: (year) =>
            mutate((s) =>
              s.handledNewYears.includes(year) ? {} : { handledNewYears: [...s.handledNewYears, year] }
            ),

          addLog: (input) => {
            const id = generateId();
            const log: LogEntry = {
              id,
              goalId: input.goalId,
              date: input.date,
              content: input.content,
              createdAt: nowIso(),
            };
            if (input.value !== undefined && Number.isFinite(input.value)) log.value = input.value;
            mutate((s) => ({ logs: [...s.logs, log] }));
            return id;
          },

          updateLog: (id, patch) =>
            mutate((s) => ({
              logs: s.logs.map((l) => {
                if (l.id !== id) return l;
                const next: LogEntry = { ...l, updatedAt: nowIso() };
                if (patch.content !== undefined) next.content = patch.content;
                if (patch.value === null) delete next.value;
                else if (patch.value !== undefined && Number.isFinite(patch.value)) next.value = patch.value;
                return next;
              }),
            })),

          deleteLog: (id) => {
            let snapshot: DeletedLog | null = null;
            mutate((s) => {
              const log = s.logs.find((l) => l.id === id);
              if (!log) return {};
              const taskIds = s.weekTasks.filter((t) => t.linkedLogId === id).map((t) => t.id);
              snapshot = { log, taskIds };
              return {
                logs: s.logs.filter((l) => l.id !== id),
                // 연결된 주간 태스크는 완료 해제 (기록이 없는데 완료로 남지 않게)
                weekTasks: s.weekTasks.map((t) =>
                  t.linkedLogId === id ? { ...t, linkedLogId: null, completed: false } : t
                ),
              };
            });
            return snapshot;
          },

          restoreLog: ({ log, taskIds }) =>
            mutate((s) => {
              if (s.logs.some((l) => l.id === log.id)) return {};
              return {
                logs: [...s.logs, log],
                weekTasks: s.weekTasks.map((t) =>
                  taskIds.includes(t.id) && t.linkedLogId === null
                    ? { ...t, linkedLogId: log.id, completed: true }
                    : t
                ),
              };
            }),

          addWeekTask: (content, goalId) =>
            mutate((s) => ({
              weekTasks: [
                ...s.weekTasks,
                {
                  id: generateId(),
                  content: content.trim(),
                  date: null,
                  goalId,
                  completed: false,
                  linkedLogId: null,
                  createdAt: nowIso(),
                },
              ],
            })),

          toggleWeekTask: (id) =>
            mutate((s) => {
              const task = s.weekTasks.find((t) => t.id === id);
              if (!task) return {};
              if (!task.completed) {
                let logs = s.logs;
                let linkedLogId: string | null = null;
                if (task.goalId && task.date) {
                  const goal = resolveGoalForDate(s.goals, task.goalId, task.date);
                  if (goal) {
                    linkedLogId = generateId();
                    // 수치는 비워 둔다: 단위형 목표에 임의의 "1" 이 더해지지 않게. 필요하면 기록 수정으로 입력.
                    logs = [
                      ...logs,
                      { id: linkedLogId, goalId: goal.id, date: task.date, content: task.content, createdAt: nowIso() },
                    ];
                  }
                }
                return {
                  logs,
                  weekTasks: s.weekTasks.map((t) => (t.id === id ? { ...t, completed: true, linkedLogId } : t)),
                };
              }
              return {
                logs: task.linkedLogId ? s.logs.filter((l) => l.id !== task.linkedLogId) : s.logs,
                weekTasks: s.weekTasks.map((t) =>
                  t.id === id ? { ...t, completed: false, linkedLogId: null } : t
                ),
              };
            }),

          moveWeekTask: (id, date) =>
            mutate((s) => {
              const task = s.weekTasks.find((t) => t.id === id);
              if (!task || task.date === date) return {};
              const linked = task.linkedLogId ? s.logs.find((l) => l.id === task.linkedLogId) : undefined;
              if (!linked) {
                return { weekTasks: s.weekTasks.map((t) => (t.id === id ? { ...t, date, linkedLogId: null } : t)) };
              }
              if (date === null) {
                // 백로그로 되돌리면 완료 기록도 거둔다
                return {
                  logs: s.logs.filter((l) => l.id !== linked.id),
                  weekTasks: s.weekTasks.map((t) =>
                    t.id === id ? { ...t, date: null, completed: false, linkedLogId: null } : t
                  ),
                };
              }
              const goal = task.goalId ? resolveGoalForDate(s.goals, task.goalId, date) : null;
              return {
                logs: s.logs.map((l) =>
                  l.id === linked.id ? { ...l, date, goalId: goal?.id ?? l.goalId, updatedAt: nowIso() } : l
                ),
                weekTasks: s.weekTasks.map((t) => (t.id === id ? { ...t, date } : t)),
              };
            }),

          deleteWeekTask: (id) => {
            let snapshot: DeletedTask | null = null;
            mutate((s) => {
              const task = s.weekTasks.find((t) => t.id === id);
              if (!task) return {};
              const log = task.linkedLogId ? s.logs.find((l) => l.id === task.linkedLogId) ?? null : null;
              snapshot = { task, log };
              return {
                weekTasks: s.weekTasks.filter((t) => t.id !== id),
                logs: log ? s.logs.filter((l) => l.id !== log.id) : s.logs,
              };
            });
            return snapshot;
          },

          restoreWeekTask: ({ task, log }) =>
            mutate((s) => {
              if (s.weekTasks.some((t) => t.id === task.id)) return {};
              const logExists = log ? s.logs.some((l) => l.id === log.id) : false;
              return {
                weekTasks: [...s.weekTasks, task],
                logs: log && !logExists ? [...s.logs, log] : s.logs,
              };
            }),

          replaceAll: (data) => {
            set({
              goals: data.goals,
              logs: data.logs,
              weekTasks: data.weekTasks,
              handledNewYears: data.handledNewYears,
            });
          },
        };
      },
      {
        name: DATA_KEY,
        version: SCHEMA_VERSION,
        storage,
        partialize: (s): AppData => ({
          goals: s.goals,
          logs: s.logs,
          weekTasks: s.weekTasks,
          handledNewYears: s.handledNewYears,
        }),
        migrate: (persisted, version) => migratePersisted(persisted, version) as unknown as DataState,
        merge: (persisted, current) => {
          if (persisted === undefined) return current;
          const { data, dropped } = coerceAppData(persisted);
          if (dropped > 0) {
            const raw = storage.lastRaw();
            if (raw) backup(ls, 'invalid', raw);
            useStorageStatus
              .getState()
              .setError(`저장된 항목 ${dropped}개가 형식이 맞지 않아 제외했습니다. 원본은 백업 키에 보관했습니다.`);
          }
          return { ...current, ...data };
        },
      }
    )
  ) as unknown as DataStore;

  return { store, storage };
}

/** 다른 탭에서 저장하면 즉시 다시 읽는다. 해제 함수를 돌려준다. */
export function connectStorageSync(store: DataStore, target: Pick<Window, 'addEventListener' | 'removeEventListener'>) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === DATA_KEY || e.key === null) void store.persist.rehydrate();
  };
  target.addEventListener('storage', onStorage);
  return () => target.removeEventListener('storage', onStorage);
}

function memoryStorage(): Storage {
  const m = new Map<string, string>();
  return {
    get length() {
      return m.size;
    },
    clear: () => m.clear(),
    getItem: (k) => (m.has(k) ? m.get(k)! : null),
    key: (i) => Array.from(m.keys())[i] ?? null,
    removeItem: (k) => void m.delete(k),
    setItem: (k, v) => void m.set(k, String(v)),
  };
}

const defaultStorage: Storage = typeof localStorage !== 'undefined' ? localStorage : memoryStorage();

export const { store: useDataStore } = createDataStore(defaultStorage);

/** 가져오기 직전 현재 저장값을 백업 키로 복사 */
export function backupCurrentData(ls: Storage = defaultStorage): boolean {
  const raw = ls.getItem(DATA_KEY);
  if (raw === null) return true;
  try {
    ls.setItem(`${BACKUP_PREFIX}before-import`, raw);
    return true;
  } catch {
    return false;
  }
}

export { memoryStorage };
