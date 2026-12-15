/**
 * 목표 팔레트 (8색, 색상환 기준 빨강→핑크).
 *
 * - fill: 픽셀(기록 있는 칸) 채움색. 테마와 무관하게 불투명.
 * - onFill: fill 위 텍스트색. 8색 모두 4.5:1 이상 (src/constants/colors.test.ts에서 검증).
 * - textLight / textDark: 라이트/다크 배경(및 fill 18% 틴트 배경) 위 텍스트색. 4.5:1 이상.
 */
export type PaletteKey =
  | 'red'
  | 'orange'
  | 'yellow'
  | 'green'
  | 'teal'
  | 'blue'
  | 'purple'
  | 'pink';

export interface PaletteColor {
  key: PaletteKey;
  name: string;
  fill: string;
  onFill: string;
  textLight: string;
  textDark: string;
}

const ON_FILL = '#111827';

export const COLOR_PALETTE: readonly PaletteColor[] = [
  { key: 'red', name: '빨강', fill: '#ff6b6b', onFill: ON_FILL, textLight: '#cb1010', textDark: '#f65a5a' },
  { key: 'orange', name: '주황', fill: '#ffa94d', onFill: ON_FILL, textLight: '#9e580d', textDark: '#f2830d' },
  { key: 'yellow', name: '노랑', fill: '#ffd43b', onFill: ON_FILL, textLight: '#84690b', textDark: '#f2c00d' },
  { key: 'green', name: '초록', fill: '#69db7c', onFill: ON_FILL, textLight: '#1e7b2d', textDark: '#31ce4b' },
  { key: 'teal', name: '청록', fill: '#38d9a9', onFill: ON_FILL, textLight: '#17785b', textDark: '#29d6a2' },
  { key: 'blue', name: '파랑', fill: '#4dabf7', onFill: ON_FILL, textLight: '#0f6ab3', textDark: '#2597f4' },
  { key: 'purple', name: '보라', fill: '#9775fa', onFill: ON_FILL, textLight: '#6b3eef', textDark: '#9a7af8' },
  { key: 'pink', name: '핑크', fill: '#f783ac', onFill: ON_FILL, textLight: '#cb1052', textDark: '#f45c92' },
] as const;

/** 목표를 찾을 수 없는 기록(삭제된 목표 등)에 쓰는 중립색 */
export const ORPHAN_COLOR: PaletteColor = {
  key: 'blue',
  name: '알 수 없음',
  fill: '#adb5bd',
  onFill: ON_FILL,
  textLight: '#495057',
  textDark: '#ced4da',
};

export const PALETTE_KEYS: readonly PaletteKey[] = COLOR_PALETTE.map((c) => c.key);

export const DEFAULT_COLOR: PaletteKey = 'red';

const BY_KEY = new Map(COLOR_PALETTE.map((c) => [c.key, c]));

export function isPaletteKey(v: unknown): v is PaletteKey {
  return typeof v === 'string' && BY_KEY.has(v as PaletteKey);
}

export function getPalette(key: PaletteKey | undefined | null): PaletteColor {
  return (key && BY_KEY.get(key)) || ORPHAN_COLOR;
}

/** 테마에 맞는 중립 배경 위 텍스트색 */
export function textColorFor(key: PaletteKey | undefined | null, theme: 'light' | 'dark'): string {
  const p = getPalette(key);
  return theme === 'dark' ? p.textDark : p.textLight;
}

/** 구버전(12색 hex) → 신규 팔레트 키 */
export const LEGACY_COLOR_MAP: Record<string, PaletteKey> = {
  '#ff6b6b': 'red',
  '#ff8787': 'red', // 코랄
  '#ffa94d': 'orange',
  '#ffd43b': 'yellow',
  '#a9e34b': 'green', // 라임
  '#69db7c': 'green',
  '#38d9a9': 'teal',
  '#3bc9db': 'teal', // 민트
  '#4dabf7': 'blue', // 하늘
  '#748ffc': 'blue',
  '#9775fa': 'purple',
  '#f783ac': 'pink',
};

const HUES: Record<PaletteKey, number> = {
  red: 0,
  orange: 31,
  yellow: 48,
  green: 129,
  teal: 162,
  blue: 207,
  purple: 255,
  pink: 339,
};

export function hueOfHex(hex: string): number | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max === min) return null;
  const d = max - min;
  let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return h * 60;
}

function hueDistance(a: number, b: number): number {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}

/** 후보 키 중 기준 색상과 색상환 거리가 가까운 순 */
export function keysByHueDistance(hue: number, candidates: readonly PaletteKey[] = PALETTE_KEYS): PaletteKey[] {
  return [...candidates].sort((a, b) => hueDistance(HUES[a], hue) - hueDistance(HUES[b], hue));
}

/** 임의의 구버전 색 값(hex 또는 키)을 팔레트 키로 */
export function legacyColorToKey(value: unknown): PaletteKey {
  if (isPaletteKey(value)) return value;
  if (typeof value !== 'string') return DEFAULT_COLOR;
  const mapped = LEGACY_COLOR_MAP[value.toLowerCase()];
  if (mapped) return mapped;
  const hue = hueOfHex(value);
  return hue === null ? DEFAULT_COLOR : keysByHueDistance(hue)[0];
}

export function hueOfKey(key: PaletteKey): number {
  return HUES[key];
}
