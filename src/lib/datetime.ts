export const formatDate = (dateString: string | null) => {
  if (!dateString) return 'Datum onbekend';
  const date = new Date(dateString);
  return date.toLocaleDateString('nl-NL', {
    weekday: 'short',
    day: 'numeric',
    month: 'short'
  });
};

export const formatDateLong = (dateString: string) => {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('nl-NL', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);
};

export const formatTime = (timeString: string | null) => {
  if (!timeString) return '';
  return timeString.substring(0, 5);
};

export const formatDateTime = (dateString: string) => {
  const date = new Date(dateString);
  const dateStr = formatDateLong(dateString);
  const timeStr = new Intl.DateTimeFormat('nl-NL', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
  
  return `${dateStr} om ${timeStr}`;
};

// Trainings, events and matches are planned in Dutch time, whatever the device's time zone.
export const APP_TIME_ZONE = 'Europe/Amsterdam';

const amsterdamParts = (date: Date) => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: APP_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00';
  return { date: `${get('year')}-${get('month')}-${get('day')}`, time: `${get('hour')}:${get('minute')}` };
};

/** Calendar date (YYYY-MM-DD) in Dutch time; `today` by default. */
export const amsterdamDate = (date: Date = new Date()): string => amsterdamParts(date).date;

/** Clock time (HH:MM) in Dutch time. */
export const amsterdamTime = (date: Date): string => amsterdamParts(date).time;

/** ISO timestamp for a Dutch date (YYYY-MM-DD) and time (HH:MM), summer and winter time included. */
export const amsterdamToIso = (date: string, time: string): string => {
  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  const asUtc = Date.UTC(y, m - 1, d, hh, mm);
  // Shift by the offset Amsterdam has at that moment; a second pass settles the DST edge.
  let guess = asUtc;
  for (let i = 0; i < 2; i++) {
    const shown = amsterdamParts(new Date(guess));
    const [sy, sm, sd] = shown.date.split('-').map(Number);
    const [sh, smin] = shown.time.split(':').map(Number);
    guess += asUtc - Date.UTC(sy, sm - 1, sd, sh, smin);
  }
  return new Date(guess).toISOString();
};

/** Weekly dates (YYYY-MM-DD) from start through end, both included. */
export const weeklyDates = (start: string, end: string): string[] => {
  const out: string[] = [];
  const [y, m, d] = start.split('-').map(Number);
  for (let t = Date.UTC(y, m - 1, d); ; t += 7 * 24 * 60 * 60 * 1000) {
    const iso = new Date(t).toISOString().slice(0, 10);
    if (iso > end || out.length >= 60) break;
    out.push(iso);
  }
  return out;
};
