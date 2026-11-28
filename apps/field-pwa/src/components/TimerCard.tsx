import { useEffect, useState } from 'react';
import { formatElapsed } from '@amazapp/domain';
export function TimerCard({
  label,
  startedAt,
  onStop,
}: {
  label: string;
  startedAt: number;
  onStop: () => void;
}) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, []);
  return (
    <section className="timer-card">
      <div>
        <span>{label}</span>
        <strong>{formatElapsed(now - startedAt)}</strong>
        <small>Running · elapsed from saved timestamp</small>
      </div>
      <button className="danger" onClick={onStop}>
        STOP
      </button>
    </section>
  );
}
