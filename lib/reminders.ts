export function reminderClock(now: Date, timezone = 'UTC') {
  try {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(now).map(part => [part.type, part.value]))
    return { date: `${parts.year}-${parts.month}-${parts.day}`, minute: Number(parts.hour) * 60 + Number(parts.minute) }
  } catch { return null }
}

export function reminderIsDue(time: string, now: Date, timezone = 'UTC') {
  const match = /^(\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?$/.exec(time)
  const clock = reminderClock(now, timezone)
  if (!match || !clock || Number(match[1]) > 23 || Number(match[2]) > 59) return false
  const minute = Number(match[1]) * 60 + Number(match[2])
  const start = Math.floor(clock.minute / 15) * 15
  return minute >= start && minute < start + 15
}
