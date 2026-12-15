import type { AppData, Goal, LogEntry, WeekTask } from '@/types';
import { isPaletteKey, keysByHueDistance, hueOfKey, legacyColorToKey, PALETTE_KEYS } from '@/constants/colors';
import type { PaletteKey } from '@/constants/colors';

/** 현재 저장 스키마 버전 (zustand persist version과 동일) */
export const SCHEMA_VERSION = 1;

export const EMPTY_DATA: AppData = { goals: [], logs: [], weekTasks: [], handledNewYears: [] };

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

type Rec = Record<string, unknown>;
const isRec = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown): string | undefined => (typeof v === 'string' ? v : undefined);
const num = (v: unknown): number | undefined =>
  typeof v === 'number' && Number.isFinite(v) ? v : undefined;
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

export function yearOf(date: string): number {
  return Number(date.slice(0, 4));
}

// ---------------------------------------------------------------------------
// v0 (구버전: 3개 키) → v1 마이그레이션
// ---------------------------------------------------------------------------

/** v0 상태: 구버전 3개 localStorage 키의 state를 합친 것 */
export interface LegacyState {
  goals?: unknown;
  todos?: unknown;
  tasks?: unknown;
}

export interface MigrationReport {
  goals: number;
  logs: number;
  weekTasks: number;
  /** completed=false 였지만 기록으로 보존된 개수 */
  formerlyIncompleteLogs: number;
  linkedTasks: number;
  /** 목표가 삭제돼 연결을 끊은 주간 태스크 */
  detachedTasks: number;
  /** id/date 등 필수 필드가 없어 옮기지 못한 레코드 (원본 키는 지우지 않음) */
  skipped: number;
}

/**
 * 구버전 데이터 마이그레이션.
 *
 * - todo → log: 모든 기록을 보존한다. `completed` 플래그는 버린다.
 *   (구버전 진행률 표시도 완료 여부와 무관하게 모든 기록 값을 합산했으므로 화면상 합계는 그대로다.)
 * - goal.currentValue / description / emoji 는 버린다 (진행률은 기록에서 계산).
 * - 색: 12색 hex → 8색 키. 같은 연도 안에서 겹치면 가까운 빈 색으로 옮긴다.
 * - 주간 태스크: 완료 + 목표 + 날짜가 있으면 구버전 매칭 규칙(목표·날짜·내용·완료)으로
 *   기록을 찾아 linkedLogId로 고정한다. 한 기록은 한 태스크에만 연결.
 */
export function migrateV0(legacy: LegacyState): { data: AppData; report: MigrationReport } {
  const report: MigrationReport = {
    goals: 0,
    logs: 0,
    weekTasks: 0,
    formerlyIncompleteLogs: 0,
    linkedTasks: 0,
    detachedTasks: 0,
    skipped: 0,
  };
  const now = new Date().toISOString();

  // goals
  const goals: Goal[] = [];
  const usedByYear = new Map<number, Set<PaletteKey>>();
  for (const raw of arr(legacy.goals)) {
    if (!isRec(raw) || !str(raw.id) || !str(raw.title) || num(raw.year) === undefined) {
      report.skipped++;
      continue;
    }
    const year = num(raw.year)!;
    const used = usedByYear.get(year) ?? new Set<PaletteKey>();
    usedByYear.set(year, used);
    let color = legacyColorToKey(raw.color);
    if (used.has(color)) {
      const free = PALETTE_KEYS.filter((k) => !used.has(k));
      if (free.length > 0) color = keysByHueDistance(hueOfKey(color), free)[0];
    }
    used.add(color);
    const target = num(raw.targetValue);
    const unit = str(raw.unit)?.trim();
    goals.push({
      id: str(raw.id)!,
      title: str(raw.title)!,
      color,
      targetValue: target !== undefined && target > 0 ? target : undefined,
      unit: unit || undefined,
      year,
      createdAt: str(raw.createdAt) ?? now,
    });
  }
  const goalIds = new Set(goals.map((g) => g.id));

  // todos → logs
  const logs: LogEntry[] = [];
  const completedById = new Map<string, boolean>();
  for (const raw of arr(legacy.todos)) {
    if (!isRec(raw) || !str(raw.id) || !str(raw.goalId) || !DATE_RE.test(str(raw.date) ?? '')) {
      report.skipped++;
      continue;
    }
    const log: LogEntry = {
      id: str(raw.id)!,
      goalId: str(raw.goalId)!,
      date: str(raw.date)!,
      content: str(raw.content) ?? '',
      value: num(raw.value),
      createdAt: str(raw.createdAt) ?? now,
    };
    if (log.value === undefined) delete log.value;
    completedById.set(log.id, raw.completed === true);
    if (raw.completed !== true) report.formerlyIncompleteLogs++;
    logs.push(log);
  }

  // week tasks
  const claimed = new Set<string>();
  const weekTasks: WeekTask[] = [];
  for (const raw of arr(legacy.tasks)) {
    if (!isRec(raw) || !str(raw.id)) {
      report.skipped++;
      continue;
    }
    const date = str(raw.date);
    let goalId = str(raw.goalId) ?? null;
    if (goalId && !goalIds.has(goalId)) {
      goalId = null;
      report.detachedTasks++;
    }
    const content = str(raw.content) ?? '';
    const completed = raw.completed === true;
    let linkedLogId: string | null = null;
    if (completed && goalId && date) {
      const match = logs.find(
        (l) =>
          !claimed.has(l.id) &&
          l.goalId === goalId &&
          l.date === date &&
          l.content === content &&
          completedById.get(l.id) === true
      );
      if (match) {
        claimed.add(match.id);
        linkedLogId = match.id;
        report.linkedTasks++;
      }
    }
    weekTasks.push({
      id: str(raw.id)!,
      content,
      date: date && DATE_RE.test(date) ? date : null,
      goalId,
      completed,
      linkedLogId,
      createdAt: str(raw.createdAt) ?? now,
    });
  }

  report.goals = goals.length;
  report.logs = logs.length;
  report.weekTasks = weekTasks.length;
  return { data: { goals, logs, weekTasks, handledNewYears: [] }, report };
}

/** persist migrate 진입점 */
export function migratePersisted(persisted: unknown, fromVersion: number): AppData {
  if (fromVersion === 0) return migrateV0(isRec(persisted) ? persisted : {}).data;
  // 미래 버전이 생기면 여기서 단계별로 올린다.
  return coerceAppData(persisted).data;
}

// ---------------------------------------------------------------------------
// v1 검증 (손상·변조 데이터 방어)
// ---------------------------------------------------------------------------

export function coerceAppData(input: unknown): { data: AppData; dropped: number } {
  let dropped = 0;
  const src = isRec(input) ? input : {};

  const goals: Goal[] = [];
  for (const g of arr(src.goals)) {
    if (isRec(g) && str(g.id) && str(g.title) && num(g.year) !== undefined && isPaletteKey(g.color)) {
      const goal: Goal = {
        id: str(g.id)!,
        title: str(g.title)!,
        color: g.color,
        year: num(g.year)!,
        createdAt: str(g.createdAt) ?? '',
      };
      if (num(g.targetValue) !== undefined) goal.targetValue = num(g.targetValue);
      if (str(g.unit)) goal.unit = str(g.unit);
      if (str(g.carriedFromId)) goal.carriedFromId = str(g.carriedFromId);
      goals.push(goal);
    } else dropped++;
  }

  const logs: LogEntry[] = [];
  for (const l of arr(src.logs)) {
    if (isRec(l) && str(l.id) && str(l.goalId) && DATE_RE.test(str(l.date) ?? '')) {
      const log: LogEntry = {
        id: str(l.id)!,
        goalId: str(l.goalId)!,
        date: str(l.date)!,
        content: str(l.content) ?? '',
        createdAt: str(l.createdAt) ?? '',
      };
      if (num(l.value) !== undefined) log.value = num(l.value);
      if (str(l.updatedAt)) log.updatedAt = str(l.updatedAt);
      logs.push(log);
    } else dropped++;
  }

  const weekTasks: WeekTask[] = [];
  for (const t of arr(src.weekTasks)) {
    if (isRec(t) && str(t.id)) {
      const date = str(t.date);
      weekTasks.push({
        id: str(t.id)!,
        content: str(t.content) ?? '',
        date: date && DATE_RE.test(date) ? date : null,
        goalId: str(t.goalId) ?? null,
        completed: t.completed === true,
        linkedLogId: str(t.linkedLogId) ?? null,
        createdAt: str(t.createdAt) ?? '',
      });
    } else dropped++;
  }

  const handledNewYears = arr(src.handledNewYears).filter(
    (y): y is number => typeof y === 'number' && Number.isInteger(y)
  );

  return { data: { goals, logs, weekTasks, handledNewYears }, dropped };
}

// ---------------------------------------------------------------------------
// 내보내기 / 가져오기
// ---------------------------------------------------------------------------

export const EXPORT_APP_ID = 'pixelog';

export interface ExportFile {
  app: typeof EXPORT_APP_ID;
  schemaVersion: number;
  exportedAt: string;
  data: AppData;
}

export function buildExport(data: AppData, now = new Date()): ExportFile {
  return {
    app: EXPORT_APP_ID,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: now.toISOString(),
    data: {
      goals: data.goals,
      logs: data.logs,
      weekTasks: data.weekTasks,
      handledNewYears: data.handledNewYears,
    },
  };
}

export type ImportResult =
  | { ok: true; data: AppData; exportedAt: string | null }
  | { ok: false; error: string };

/** 가져오기 파일 파싱. 실패하면 이유를 돌려주고, 호출 측은 기존 데이터를 건드리지 않는다. */
export function parseImport(text: string): ImportResult {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, error: 'JSON 형식이 아닙니다.' };
  }
  if (!isRec(json) || json.app !== EXPORT_APP_ID || !isRec(json.data)) {
    return { ok: false, error: 'Pixel Log 내보내기 파일이 아닙니다.' };
  }
  const version = num(json.schemaVersion);
  if (version === undefined || version > SCHEMA_VERSION) {
    return { ok: false, error: '더 새로운 버전에서 만든 파일입니다. 앱을 업데이트한 뒤 다시 시도하세요.' };
  }
  const migrated = version < SCHEMA_VERSION ? migratePersisted(json.data, version) : json.data;
  const { data, dropped } = coerceAppData(migrated);
  if (dropped > 0) {
    return { ok: false, error: `손상된 항목이 ${dropped}개 있어 가져오지 않았습니다.` };
  }
  return { ok: true, data, exportedAt: str(json.exportedAt) ?? null };
}

// ---------------------------------------------------------------------------
// 진행률 / 목표 해석
// ---------------------------------------------------------------------------

/**
 * 목표 진행률 = 기록 합 하나.
 * - 단위가 있는 목표: 기록 수치(value)의 합 (수치 없는 기록은 0)
 * - 단위가 없는 목표: 기록 개수
 */
export function goalProgress(goal: Pick<Goal, 'id' | 'unit'>, logs: readonly LogEntry[]): number {
  let total = 0;
  for (const l of logs) {
    if (l.goalId !== goal.id) continue;
    total += goal.unit ? l.value ?? 0 : 1;
  }
  return total;
}

export function progressByGoal(goals: readonly Goal[], logs: readonly LogEntry[]): Map<string, number> {
  const byId = new Map(goals.map((g) => [g.id, g]));
  const out = new Map<string, number>(goals.map((g) => [g.id, 0]));
  for (const l of logs) {
    const g = byId.get(l.goalId);
    if (!g) continue;
    out.set(g.id, (out.get(g.id) ?? 0) + (g.unit ? l.value ?? 0 : 1));
  }
  return out;
}

function lineageRoot(goal: Goal, byId: Map<string, Goal>): string {
  let cur = goal;
  const seen = new Set<string>();
  while (cur.carriedFromId && !seen.has(cur.id)) {
    seen.add(cur.id);
    const parent = byId.get(cur.carriedFromId);
    if (!parent) return cur.carriedFromId;
    cur = parent;
  }
  return cur.id;
}

/**
 * 주간 태스크 완료 시 기록을 붙일 목표.
 * 날짜의 연도와 목표 연도가 다르면(연말 주간에 1월 초 완료 등), 같은 계보(이어가기)로
 * 만든 그 연도 목표를 쓴다. 없으면 원래 목표를 그대로 쓴다.
 */
export function resolveGoalForDate(goals: readonly Goal[], goalId: string, date: string): Goal | null {
  const byId = new Map(goals.map((g) => [g.id, g]));
  const goal = byId.get(goalId);
  if (!goal) return null;
  const y = yearOf(date);
  if (goal.year === y) return goal;
  const root = lineageRoot(goal, byId);
  const successor = goals.find((g) => g.year === y && lineageRoot(g, byId) === root);
  return successor ?? goal;
}
