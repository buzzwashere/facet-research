import { DATE_FORMAT } from '@/api/dates'
import { formatCoordinates } from '@/api/near'
import type { NewsReport } from '@/api/types'

/** Wording that the card and the list row share. */

export const PRIORITY = {
  high: { label: 'High priority', color: 'error' },
  medium: { label: 'Medium', color: 'warning' },
  low: { label: 'Low', color: undefined },
}

/** "London · Dec 25, 2026 · Harbor Press" */
export const originLine = (report: NewsReport) =>
  [
    report.location.name ?? formatCoordinates(report.location),
    DATE_FORMAT.format(new Date(report.publishedAt)),
    report.source,
  ].join(' · ')
