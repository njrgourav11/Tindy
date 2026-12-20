/** "23:30" -> "11:30 pm", "11:00" -> "11 am", "23:59" -> "midnight". Bad input is returned unchanged. */
export function formatHour(hhmm: string): string {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!m) return hhmm;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return hhmm;
  if (h === 23 && min === 59) return 'midnight';
  if (h === 12 && min === 0) return 'noon';
  const suffix = h < 12 ? 'am' : 'pm';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return min === 0 ? `${h12} ${suffix}` : `${h12}:${String(min).padStart(2, '0')} ${suffix}`;
}

export function formatHours(opensAt: string, closesAt: string): string {
  return `${formatHour(opensAt)} – ${formatHour(closesAt)}`;
}
