import type { PaletteKey } from '@/constants/colors';

export type { PaletteKey };

export interface Goal {
  id: string;
  title: string;
  color: PaletteKey;
  targetValue?: number;
  unit?: string;
  year: number;
  createdAt: string;
  /** 작년 목표를 이어받아 만든 경우 원본 목표 id */
  carriedFromId?: string;
}

/** 기록 = 이미 한 일. 완료 여부 개념이 없다. */
export interface LogEntry {
  id: string;
  goalId: string;
  date: string; // YYYY-MM-DD (로컬)
  content: string;
  value?: number;
  createdAt: string;
  updatedAt?: string;
}

export interface WeekTask {
  id: string;
  content: string;
  date: string | null; // null = 미배정, "YYYY-MM-DD" = 배정됨
  goalId: string | null; // null = 독립 태스크, 값 있으면 완료 시 연간 기록 생성
  completed: boolean;
  /** 완료로 생성된 연간 기록 id. 문자열 매칭 대신 이 id로만 동기화한다. */
  linkedLogId: string | null;
  createdAt: string;
}

export interface AppData {
  goals: Goal[];
  logs: LogEntry[];
  weekTasks: WeekTask[];
  /** "작년 목표 이어가기"를 이미 처리(이어가기/건너뛰기)한 연도 */
  handledNewYears: number[];
}
