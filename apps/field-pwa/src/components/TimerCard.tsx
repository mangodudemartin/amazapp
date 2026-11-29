import { useEffect, useState } from 'react';
import { formatElapsed } from '@amazapp/domain';
import { milestoneReached } from '@amazapp/domain';
import { speech } from '../services/capabilities';
export function TimerCard({
  label,
  startedAt,
  onStop,
  actionLabel = 'STOP',
  tone = 'active',
}: {
  label: string;
  startedAt: number;
  onStop: () => unknown;
  actionLabel?: string;
  tone?: 'active' | 'resus';
}) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    let previous = 0;
    const id = setInterval(() => {
      const current = Date.now();
      const elapsed = current - startedAt;
      if (milestoneReached(previous, elapsed))
        speech.announce(`${Math.floor(elapsed / 30_000) * 30} seconds elapsed`);
      previous = elapsed;
      setNow(current);
    }, 250);
    return () => clearInterval(id);
  }, [startedAt]);
  return (
    <section className={`timer-card ${tone}`}>
      <div>
        <span>{label}</span>
        <strong>{formatElapsed(now - startedAt)}</strong>
        <small>Elapsed · announced every 30 seconds</small>
      </div>
      <button className={actionLabel === 'STOP' ? 'danger' : 'light'} onClick={() => void onStop()}>
        {actionLabel}
      </button>
    </section>
  );
}
