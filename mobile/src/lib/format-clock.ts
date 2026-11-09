/** A video time as minutes and seconds, such as "0:09" or "1:05". Unknown or negative is "0:00". */
export function formatClock(seconds: number): string {
  const whole = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  const minutes = Math.floor(whole / 60);
  const rest = String(whole % 60).padStart(2, '0');
  return `${minutes}:${rest}`;
}

/** How far through a video, from 0 to 1, safe before the length is known. */
export function playedShare(current: number, total: number): number {
  if (!Number.isFinite(current) || !Number.isFinite(total) || total <= 0) return 0;
  return Math.min(1, Math.max(0, current / total));
}
