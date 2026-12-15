import { describe, expect, it } from 'vitest';
import { COLOR_PALETTE, ORPHAN_COLOR, legacyColorToKey } from './colors';

const hex2rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lin = (v: number) => {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const lum = (h: string) => {
  const [r, g, b] = hex2rgb(h);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
};
export const contrast = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
const mix = (fg: string, bg: string, a: number) => {
  const f = hex2rgb(fg);
  const b = hex2rgb(bg);
  return '#' + f.map((v, i) => Math.round(v * a + b[i] * (1 - a)).toString(16).padStart(2, '0')).join('');
};

// index.css: --background 라이트 0 0% 100%, 다크 222 47% 6%
const LIGHT_BG = '#ffffff';
const DARK_BG = '#080c16';
const TINT = 0x2e / 255; // TodoForm 칩 배경 알파

describe('팔레트 대비 (WCAG AA 4.5:1)', () => {
  const rows = [...COLOR_PALETTE, ORPHAN_COLOR];
  it.each(rows.map((c) => [c.name, c] as const))('%s', (_n, c) => {
    expect(contrast(c.onFill, c.fill)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.textLight, LIGHT_BG)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.textLight, mix(c.fill, LIGHT_BG, TINT))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.textDark, DARK_BG)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.textDark, mix(c.fill, DARK_BG, TINT))).toBeGreaterThanOrEqual(4.5);
  });

  it('대비표 출력', () => {
    const table = rows.map((c) => ({
      color: c.name,
      fill: c.fill,
      onFill: contrast(c.onFill, c.fill).toFixed(2),
      light: contrast(c.textLight, LIGHT_BG).toFixed(2),
      lightTint: contrast(c.textLight, mix(c.fill, LIGHT_BG, TINT)).toFixed(2),
      dark: contrast(c.textDark, DARK_BG).toFixed(2),
      darkTint: contrast(c.textDark, mix(c.fill, DARK_BG, TINT)).toFixed(2),
    }));
    console.table(table);
    expect(table).toHaveLength(9);
  });

  it('8색, 키 중복 없음', () => {
    expect(new Set(COLOR_PALETTE.map((c) => c.key)).size).toBe(8);
  });

  it('구버전 hex 매핑', () => {
    expect(legacyColorToKey('#ff8787')).toBe('red');
    expect(legacyColorToKey('#3bc9db')).toBe('teal');
    expect(legacyColorToKey('#123456')).toBe('blue');
    expect(legacyColorToKey(undefined)).toBe('red');
  });
});
