export const IST_TIME_ZONE = 'Asia/Kolkata';

export function getIstDateKey(date: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: IST_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(date);
}

export function getIstTimeHHMM(date: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: IST_TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const formatted = formatter.format(date);
  return formatted === '24:00' ? '00:00' : formatted;
}

export function addDaysToDateKey(dateKey: string, days: number): string {
  const [year, month, day] = dateKey.split('-').map(Number);
  if (year === undefined || month === undefined || day === undefined) {
    throw new Error(`Invalid date key: ${dateKey}`);
  }
  const utc = new Date(Date.UTC(year, month - 1, day + days));
  return utc.toISOString().slice(0, 10);
}

export function buildIstDateTimeIso(dateKey: string, timeHHMM: string): string {
  return `${dateKey}T${timeHHMM}:00+05:30`;
}

export function getUpcomingNightDateKeys(count = 7, now: Date = new Date()): string[] {
  const today = getIstDateKey(now);
  return Array.from({ length: count }, (_, idx) => addDaysToDateKey(today, idx));
}

export function isCheckInPassed(checkInIso: string, nowMs: number = Date.now()): boolean {
  return new Date(checkInIso).getTime() <= nowMs;
}

export function formatIstDate(dateKey: string, locale = 'en-IN'): string {
  const anchor = new Date(buildIstDateTimeIso(dateKey, '12:00'));
  return new Intl.DateTimeFormat(locale, {
    timeZone: IST_TIME_ZONE,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(anchor);
}

export function formatIstTime(iso: string, locale = 'en-IN'): string {
  const date = new Date(iso);
  const timeText = new Intl.DateTimeFormat(locale, {
    timeZone: IST_TIME_ZONE,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date);
  return `${timeText} IST`;
}

export function formatIstDateTime(iso: string, locale = 'en-IN'): string {
  const date = new Date(iso);
  const dateText = new Intl.DateTimeFormat(locale, {
    timeZone: IST_TIME_ZONE,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
  return `${dateText}, ${formatIstTime(iso, locale)}`;
}
