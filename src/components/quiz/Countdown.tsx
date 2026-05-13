import { useEffect, useState } from "react";

export const Countdown = ({
  startedAt,
  limitSec,
  onExpire,
}: {
  startedAt: string;
  limitSec: number;
  onExpire?: () => void;
}) => {
  const [remaining, setRemaining] = useState(limitSec);
  useEffect(() => {
    const start = new Date(startedAt).getTime();
    const tick = () => {
      const r = Math.max(0, limitSec - (Date.now() - start) / 1000);
      setRemaining(r);
      if (r <= 0) onExpire?.();
    };
    tick();
    const id = setInterval(tick, 100);
    return () => clearInterval(id);
  }, [startedAt, limitSec, onExpire]);

  const pct = Math.max(0, Math.min(100, (remaining / limitSec) * 100));
  return (
    <div className="flex items-center gap-3">
      <div className="flex-1 h-2 rounded-full bg-secondary overflow-hidden">
        <div className="h-full bg-foreground transition-all" style={{ width: `${pct}%` }} />
      </div>
      <span className="font-mono tabular-nums text-sm w-10 text-right">{Math.ceil(remaining)}s</span>
    </div>
  );
};