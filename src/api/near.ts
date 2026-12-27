/** "Near" filters are written as "lat,lon,km", for example "51.51,-0.13,250". */

export interface Coordinates {
  lat: number
  lon: number
}
export interface Place extends Coordinates {
  name: string
}
export interface NearValue extends Coordinates {
  km: number
}

export const RADII_KM = [50, 100, 250, 500, 1000]
export const DEFAULT_RADIUS_KM = 250

export const formatNear = ({ lat, lon, km }: NearValue): string => `${lat},${lon},${km}`

const inRange = (lat: number, lon: number) => Math.abs(lat) <= 90 && Math.abs(lon) <= 180

export function parseNear(value: string | undefined): NearValue | null {
  const parts = (value ?? '').split(',')
  const [lat = NaN, lon = NaN, km = NaN] = parts.map((p) => (p.trim() ? Number(p) : NaN))
  return parts.length === 3 && inRange(lat, lon) && km > 0 ? { lat, lon, km } : null
}

/** Reads typed coordinates such as "51.5, -0.12". */
export function parseCoordinates(text: string): Coordinates | null {
  const match = /^\s*(-?\d+(?:\.\d+)?)\s*[,\s]\s*(-?\d+(?:\.\d+)?)\s*$/.exec(text)
  if (!match) return null
  const lat = Number(match[1])
  const lon = Number(match[2])
  return inRange(lat, lon) ? { lat, lon } : null
}

export const formatCoordinates = ({ lat, lon }: Coordinates): string =>
  `${lat.toFixed(2)}, ${lon.toFixed(2)}`

export function describeNear(value: string, places: Place[]): string {
  const near = parseNear(value)
  if (!near) return value
  const place = places.find((p) => p.lat === near.lat && p.lon === near.lon)
  return `Within ${near.km} km of ${place?.name ?? formatCoordinates(near)}`
}

/** Great-circle distance. */
export function distanceKm(a: Coordinates, b: Coordinates): number {
  const rad = (degrees: number) => (degrees * Math.PI) / 180
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)))
}
