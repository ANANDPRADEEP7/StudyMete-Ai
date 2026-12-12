export function toLocalDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseLocalDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function getMondayOfWeek(dateInput = new Date()) {
  const date =
    typeof dateInput === 'string' ? parseLocalDate(dateInput) : new Date(dateInput);
  const day = date.getDay(); // 0=Sun, 1=Mon, ...
  const diffToMonday = day === 0 ? -6 : 1 - day;
  date.setDate(date.getDate() + diffToMonday);
  return toLocalDateString(date);
}

export function addDays(dateStr, offset) {
  const date = parseLocalDate(dateStr);
  date.setDate(date.getDate() + offset);
  return toLocalDateString(date);
}

export function getWeekDays(weekStartStr) {
  const todayStr = toLocalDateString(new Date());

  return Array.from({ length: 7 }, (_, index) => {
    const dateStr = addDays(weekStartStr, index);
    const dateObj = parseLocalDate(dateStr);

    return {
      date: dateStr,
      shortDay: dateObj.toLocaleDateString(undefined, { weekday: 'short' }),
      fullDay: dateObj.toLocaleDateString(undefined, { weekday: 'long' }),
      dateLabel: dateObj.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      }),
      isToday: dateStr === todayStr,
    };
  });
}

export function formatWeekRange(weekStartStr) {
  const start = parseLocalDate(weekStartStr);
  const end = parseLocalDate(addDays(weekStartStr, 6));

  const startLabel = start.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
  const endLabel = end.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return `${startLabel} – ${endLabel}`;
}

export function timeToMinutes(hhmm) {
  if (!hhmm || typeof hhmm !== 'string') return 0;
  const [h, m] = hhmm.slice(0, 5).split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function formatTime12h(hhmm) {
  if (!hhmm) return '';
  const [hStr, mStr] = hhmm.slice(0, 5).split(':');
  const h = Number(hStr);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 || 12;
  return `${hour12}:${mStr} ${period}`;
}

export function formatDuration(minutes) {
  const total = Number(minutes) || 0;
  const hrs = Math.floor(total / 60);
  const mins = total % 60;
  if (hrs > 0 && mins > 0) return `${hrs}h ${mins}m`;
  if (hrs > 0) return `${hrs}h`;
  return `${mins}m`;
}

export function computeHourBounds(sessions) {
  let minHour = 6;
  let maxHour = 22;

  for (const session of sessions) {
    const startH = Math.floor(timeToMinutes(session.start_time) / 60);
    const endMins = timeToMinutes(session.end_time);
    const endH = Math.ceil(endMins / 60);
    if (startH < minHour) minHour = Math.max(0, startH);
    if (endH > maxHour) maxHour = Math.min(24, endH);
  }

  return { minHour, maxHour };
}

