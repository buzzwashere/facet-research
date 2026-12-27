import { formatCoordinates } from '@/api/near'
import type { NewsReport } from '@/api/types'

/** Wording that the card and the list row share. */

export const PRIORITY = {
  high: { label: 'High priority', color: 'error' },
  medium: { label: 'Medium', color: 'secondary' },
  low: { label: 'Low', color: undefined },
}

const date = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' })

/** "Weather · Flood · Warning" */
export const topicLine = (report: NewsReport) =>
  [report.type, ...Object.values(report.details)].join(' · ')

/** "London · Dec 25, 2026 · Harbor Press" */
export const originLine = (report: NewsReport) =>
  [
    report.location.name ?? formatCoordinates(report.location),
    date.format(new Date(report.publishedAt)),
    report.source,
  ].join(' · ')
