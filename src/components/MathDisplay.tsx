import { MathDisplayValue } from '../types/game';

interface MathDisplayProps {
  value: MathDisplayValue;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export function MathDisplay({ value, size = 'lg' }: MathDisplayProps) {
  const sizeClasses = {
    sm: 'text-base',
    md: 'text-xl',
    lg: 'text-2xl sm:text-3xl',
    xl: 'text-3xl sm:text-4xl',
  }[size];

  const fracTextClasses = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-lg sm:text-xl',
    xl: 'text-xl sm:text-2xl',
  }[size];

  if (value.decimal !== undefined && value.numerator === undefined) {
    return (
      <span className={`font-mono-num font-bold tracking-tight ${sizeClasses}`}>
        {value.decimal}
      </span>
    );
  }

  if (value.numerator !== undefined && value.denominator !== undefined) {
    return (
      <span className={`inline-flex items-center gap-1.5 font-mono-num font-bold ${sizeClasses}`}>
        {value.whole !== undefined && value.whole > 0 && (
          <span className="leading-none">{value.whole}</span>
        )}
        <span className={`inline-flex flex-col items-center leading-none ${fracTextClasses}`}>
          <span className="px-1.5 pb-0.5 border-b-2 border-current">{value.numerator}</span>
          <span className="px-1.5 pt-0.5">{value.denominator}</span>
        </span>
      </span>
    );
  }

  return <span className={`font-bold ${sizeClasses}`}>{value.text ?? ''}</span>;
}

interface FractionVisualBarProps {
  numerator: number;
  denominator: number;
}

export function FractionVisualBar({ numerator, denominator }: FractionVisualBarProps) {
  const safeDen = Math.max(1, Math.min(25, denominator));
  const clampedNum = Math.max(0, Math.min(safeDen, numerator));

  if (denominator > 25) {
    const pct = Math.min(100, Math.round((numerator / denominator) * 100));
    return (
      <div className="w-full max-w-sm mx-auto">
        <div className="h-4 w-full rounded-md bg-slate-800 border border-slate-700 overflow-hidden">
          <div
            className="h-full bg-amber-400 transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="mt-1 text-center text-xs text-slate-300 font-mono-num">
          {numerator}/{denominator} ({pct}%)
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-sm mx-auto">
      <div
        className="grid gap-1 p-1.5 rounded-lg bg-slate-900/90 border border-slate-700"
        style={{ gridTemplateColumns: `repeat(${safeDen}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: safeDen }).map((_, i) => (
          <div
            key={i}
            className={`h-6 rounded-sm transition-colors ${
              i < clampedNum ? 'bg-amber-400' : 'bg-slate-800'
            }`}
          />
        ))}
      </div>
      <div className="mt-1.5 text-center text-xs text-slate-300 font-mono-num">
        ระบายสี {numerator} ส่วน จากทั้งหมด {denominator} ส่วน
      </div>
    </div>
  );
}
