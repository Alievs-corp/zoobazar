import { useEffect, useState } from 'react';

const SECOND_MS = 1000;

export function secondsUntil(deadline: number, now: number): number {
  return Math.max(0, Math.ceil((deadline - now) / SECOND_MS));
}

export function formatCountdown(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${minutes}:${String(rest).padStart(2, '0')}`;
}

export function useSecondsUntil(deadline: number): number {
  const [now, setNow] = useState(() => Date.now());
  const running = secondsUntil(deadline, now) > 0;

  useEffect(() => {
    setNow(Date.now());
  }, [deadline]);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setNow(Date.now()), SECOND_MS);
    return () => clearInterval(timer);
  }, [running]);

  return secondsUntil(deadline, now);
}
