const formatters = new Map<string, Intl.DateTimeFormat>()
export function calendarDay(value: string | Date, timezone = 'UTC') {
  let formatter = formatters.get(timezone)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' })
    if (formatters.size >= 32) formatters.clear()
    formatters.set(timezone, formatter)
  }
  const parts = Object.fromEntries(formatter.formatToParts(new Date(value)).map(part => [part.type, part.value]))
  return `${parts.year}-${parts.month}-${parts.day}`
}
export function shiftDay(day: string, offset: number) {
  const date = new Date(`${day}T12:00:00Z`)
  date.setUTCDate(date.getUTCDate() + offset)
  return date.toISOString().slice(0, 10)
}
export function recentDays(today: string, count: number) {
  return Array.from({ length: count }, (_, index) => shiftDay(today, index - count + 1))
}
export function currentStreak(days: Set<string>, today: string) {
  let day = days.has(today) ? today : shiftDay(today, -1)
  let streak = 0
  while (days.has(day)) { streak++; day = shiftDay(day, -1) }
  return streak
}
