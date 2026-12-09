import { useCountdown } from "../useCountdown";

export function Timer({ deadline, total }: { deadline: number; total: number }) {
  const left = useCountdown(deadline);
  const pct = total > 0 ? Math.max(0, Math.min(100, (left / total) * 100)) : 0;
  const urgent = left <= 10;

  return (
    <div className={`timer ${urgent ? "timer--urgent" : ""}`} role="timer" aria-live="off">
      <div className="timer__bar">
        <div className="timer__fill" style={{ width: `${pct}%` }} />
      </div>
      <span className="timer__count">{left}s</span>
    </div>
  );
}
