// Races run on the UAE's own calendar day, so "today" is the date in Dubai, not on the server's clock.
export function uaeToday(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dubai' }).format(
    now,
  );
}

export function uaeYear(now = new Date()): number {
  return Number(uaeToday(now).slice(0, 4));
}
