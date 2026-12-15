interface GoalProgressProps {
  current: number;
  target?: number;
  unit?: string;
  color: string;
}

/** 진행률 = 기록 합. 단위가 없으면 기록 개수(회). */
export function GoalProgress({ current, target, unit, color }: GoalProgressProps) {
  const suffix = unit ?? '회';
  const percentage = target ? Math.min((current / target) * 100, 100) : 0;
  const shown = Number.isInteger(current) ? current : Math.round(current * 100) / 100;

  return (
    <span className="block space-y-1">
      {target ? (
        <span
          className="block h-1.5 bg-muted rounded-full overflow-hidden"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={target}
          aria-valuenow={Math.min(current, target)}
          aria-label="진행률"
        >
          <span
            className="block h-full rounded-full transition-all duration-300"
            style={{ width: `${percentage}%`, backgroundColor: color }}
          />
        </span>
      ) : null}
      <span className="flex justify-between text-xs text-muted-foreground tabular-nums">
        <span>
          {shown}
          {suffix}
        </span>
        {target ? (
          <span>
            {target}
            {suffix}
          </span>
        ) : null}
      </span>
    </span>
  );
}
