import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { COLOR_PALETTE, type PaletteKey } from '@/constants/colors';

interface ColorPickerProps {
  value: PaletteKey;
  onChange: (color: PaletteKey) => void;
  /** 같은 연도의 다른 목표가 쓰는 색 (구분이 어려워지므로 표시만 한다) */
  usedColors?: ReadonlySet<PaletteKey>;
  labelledBy?: string;
}

export function ColorPicker({ value, onChange, usedColors, labelledBy }: ColorPickerProps) {
  const move = (dir: 1 | -1) => {
    const i = COLOR_PALETTE.findIndex((c) => c.key === value);
    const next = COLOR_PALETTE[(i + dir + COLOR_PALETTE.length) % COLOR_PALETTE.length];
    onChange(next.key);
    requestAnimationFrame(() => document.getElementById(`color-${next.key}`)?.focus());
  };

  return (
    <div
      role="radiogroup"
      aria-labelledby={labelledBy}
      className="flex flex-wrap gap-2"
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault();
          move(1);
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault();
          move(-1);
        }
      }}
    >
      {COLOR_PALETTE.map((color) => {
        const selected = value === color.key;
        const used = !selected && usedColors?.has(color.key);
        return (
          <button
            key={color.key}
            id={`color-${color.key}`}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={`${color.name}${used ? ' (다른 목표가 사용 중)' : ''}`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(color.key)}
            className={cn(
              'relative w-7 h-7 rounded-md transition-transform flex items-center justify-center',
              'hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
              selected && 'ring-2 ring-foreground ring-offset-2 ring-offset-background'
            )}
            style={{ backgroundColor: color.fill, color: color.onFill }}
            title={`${color.name}${used ? ' · 사용 중' : ''}`}
          >
            {selected && <Check className="w-4 h-4" strokeWidth={3} aria-hidden="true" />}
            {used && (
              <span
                aria-hidden="true"
                className="absolute -bottom-1 -right-1 w-2.5 h-2.5 rounded-full border-2 border-background"
                style={{ backgroundColor: color.onFill }}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
