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

/** The first length that is really known, in seconds, or 0: a player says 0 until its video has loaded. */
export function knownLength(...lengths: readonly (number | null | undefined)[]): number {
  return lengths.find((one) => one && Number.isFinite(one) && one > 0) ?? 0;
}

/**
 * The time shown on a video: its length, or how far it is once started, and nothing before the
 * length is known. The length is rounded as it is when a video is chosen, so it never changes on Play.
 */
export function videoTime(current: number, total: number, started: boolean): string | undefined {
  const length = total > 0 ? formatClock(Math.max(1, Math.round(total))) : undefined;
  if (!started) return length;
  if (!length) return formatClock(current);
  // A played time rounds down, so a video that ended would stop one second before its length.
  return `${total - current < 0.5 ? length : formatClock(current)} / ${length}`;
}
