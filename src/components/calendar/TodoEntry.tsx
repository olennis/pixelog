interface TodoEntryProps {
  content: string;
  value?: number;
  unit?: string;
  /** 칸 채움색과 다른 목표의 기록일 때 그 목표 색 표식 */
  markerColor?: string;
}

/** 채워진 칸 안의 기록 한 줄. 글자색은 칸의 onFill을 상속한다. */
export function TodoEntry({ content, value, unit, markerColor }: TodoEntryProps) {
  const displayText = value !== undefined && unit ? `${value}${unit} ${content}` : content;

  return (
    <div className="flex items-center gap-1 text-xs leading-4 min-w-0" title={displayText}>
      {markerColor && (
        <span
          className="w-1.5 h-1.5 flex-shrink-0"
          style={{ backgroundColor: markerColor, boxShadow: '0 0 0 1px currentColor' }}
        />
      )}
      <span className="truncate">{displayText}</span>
    </div>
  );
}
