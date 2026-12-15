import { create } from 'zustand';
import { getMonday, parseDate, todayString } from '@/utils/date';

export type Theme = 'light' | 'dark';
type ViewMode = 'year' | 'week';

export const THEME_KEY = 'pixelog-theme';
export const ZOOM_STEPS = [1, 1.25, 1.5, 2, 3] as const;

export interface Toast {
  id: number;
  message: string;
  actionLabel?: string;
  action?: () => void;
}

interface UIStore {
  today: string;
  selectedDate: string | null;
  selectedGoalId: string | null;
  currentYear: number;
  isTodoModalOpen: boolean;
  isGoalModalOpen: boolean;
  editingGoalId: string | null;
  zoomLevel: number;
  sidebarWidth: number;
  theme: Theme;
  viewMode: ViewMode;
  currentWeekStart: string;
  /** 수동으로 연 "작년 목표 이어가기" 대상 연도 */
  carryOverYear: number | null;
  /** 이번 세션에서 자동 이어가기 안내를 닫았는지 ("작년 보기"를 누른 경우) */
  newYearPromptSnoozed: boolean;
  toast: Toast | null;

  refreshToday: () => void;
  setSelectedGoal: (goalId: string | null) => void;
  setCurrentYear: (year: number) => void;
  openTodoModal: (date: string) => void;
  closeTodoModal: () => void;
  openGoalModal: (goalId?: string) => void;
  closeGoalModal: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
  setSidebarWidth: (width: number) => void;
  toggleTheme: () => void;
  syncThemeFromStorage: () => void;
  setViewMode: (mode: ViewMode) => void;
  prevWeek: () => void;
  nextWeek: () => void;
  openCarryOver: (year: number) => void;
  closeCarryOver: () => void;
  snoozeNewYearPrompt: () => void;
  showToast: (t: Omit<Toast, 'id'>) => void;
  dismissToast: () => void;
}

function readTheme(): Theme {
  try {
    return localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

function applyTheme(theme: Theme) {
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }
}

const initialTheme = typeof localStorage !== 'undefined' ? readTheme() : 'dark';
applyTheme(initialTheme);

const initialToday = todayString();

export const useUIStore = create<UIStore>((set) => ({
  today: initialToday,
  selectedDate: null,
  selectedGoalId: null,
  currentYear: parseDate(initialToday).year,
  isTodoModalOpen: false,
  isGoalModalOpen: false,
  editingGoalId: null,
  zoomLevel: 1,
  sidebarWidth: 180,
  theme: initialTheme,
  viewMode: 'year',
  currentWeekStart: getMonday(new Date()),
  carryOverYear: null,
  newYearPromptSnoozed: false,
  toast: null,

  // 탭을 켜 둔 채 자정/연도가 바뀌어도 오늘·연도가 따라가게 한다
  refreshToday: () =>
    set((state) => {
      const today = todayString();
      if (today === state.today) return {};
      const prevYear = parseDate(state.today).year;
      const nextYear = parseDate(today).year;
      const prevMonday = getMonday(new Date(prevYear, parseDate(state.today).month - 1, parseDate(state.today).day));
      return {
        today,
        currentYear: state.currentYear === prevYear ? nextYear : state.currentYear,
        currentWeekStart: state.currentWeekStart === prevMonday ? getMonday(new Date()) : state.currentWeekStart,
        newYearPromptSnoozed: prevYear === nextYear ? state.newYearPromptSnoozed : false,
      };
    }),

  setSelectedGoal: (goalId) => set({ selectedGoalId: goalId }),

  setCurrentYear: (year) => set({ currentYear: year, selectedGoalId: null }),

  openTodoModal: (date) => set({ isTodoModalOpen: true, selectedDate: date }),

  closeTodoModal: () => set({ isTodoModalOpen: false }),

  openGoalModal: (goalId) => set({ isGoalModalOpen: true, editingGoalId: goalId ?? null }),

  closeGoalModal: () => set({ isGoalModalOpen: false, editingGoalId: null }),

  zoomIn: () =>
    set((state) => ({ zoomLevel: ZOOM_STEPS.find((z) => z > state.zoomLevel) ?? state.zoomLevel })),

  zoomOut: () =>
    set((state) => ({
      zoomLevel: [...ZOOM_STEPS].reverse().find((z) => z < state.zoomLevel) ?? state.zoomLevel,
    })),

  setSidebarWidth: (width) => set({ sidebarWidth: Math.max(160, Math.min(400, width)) }),

  toggleTheme: () =>
    set((state) => {
      const next: Theme = state.theme === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch {
        /* 저장 실패해도 현재 탭 테마는 바뀐다 */
      }
      return { theme: next };
    }),

  syncThemeFromStorage: () => {
    const theme = readTheme();
    applyTheme(theme);
    set({ theme });
  },

  setViewMode: (mode) => set({ viewMode: mode }),

  prevWeek: () =>
    set((state) => {
      const { year, month, day } = parseDate(state.currentWeekStart);
      return { currentWeekStart: getMonday(new Date(year, month - 1, day - 7)) };
    }),

  nextWeek: () =>
    set((state) => {
      const { year, month, day } = parseDate(state.currentWeekStart);
      return { currentWeekStart: getMonday(new Date(year, month - 1, day + 7)) };
    }),

  openCarryOver: (year) => set({ carryOverYear: year }),
  closeCarryOver: () => set({ carryOverYear: null }),
  snoozeNewYearPrompt: () => set({ newYearPromptSnoozed: true, carryOverYear: null }),

  showToast: (t) => set({ toast: { ...t, id: Date.now() } }),
  dismissToast: () => set({ toast: null }),
}));
