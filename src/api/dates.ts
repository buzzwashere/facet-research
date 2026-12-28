/**
 * Custom date filters are written as "2026-12-01..2026-12-15". Both days are
 * included, and either side may be left out: "2026-12-01.." has no end.
 * Days are in UTC, like the publication times.
 */
export interface DateRange {
  start: string
  end: string
}

const SEPARATOR = '..'
const DAY_MS = 86_400_000

/** A real calendar day written as "2026-12-01". */
function isDay(text: string): boolean {
  const time = /^\d{4}-\d{2}-\d{2}$/.test(text) ? Date.parse(text) : NaN
  return !Number.isNaN(time) && toDay(time) === text
}

const toDay = (time: number) => new Date(time).toISOString().slice(0, 10)

export const nextDay = (day: string): string => toDay(Date.parse(day) + DAY_MS)

export const formatDateRange = ({ start, end }: DateRange): string => start + SEPARATOR + end

/** Null when the text is not a range, has no dates, or ends before it starts. */
export function parseDateRange(value: string | undefined): DateRange | null {
  const [start = '', end = '', ...rest] = (value ?? '').split(SEPARATOR)
  if (!value?.includes(SEPARATOR) || rest.length || !(start || end)) return null
  if ((start && !isDay(start)) || (end && !isDay(end))) return null
  return start && end && end < start ? null : { start, end }
}

export const isInRange = (day: string, { start, end }: DateRange): boolean =>
  (!start || day >= start) && (!end || day <= end)

/** Dates everywhere use UTC, so what a report shows agrees with what the filters find. */
export const DATE_FORMAT = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' })

export function describeDateRange({ start, end }: DateRange): string {
  if (!end) return `From ${DATE_FORMAT.format(new Date(start))}`
  if (!start) return `Until ${DATE_FORMAT.format(new Date(end))}`
  return DATE_FORMAT.formatRange(new Date(start), new Date(end))
}
