// Records saved before the map location existed kept a Google Maps link in
// `linkMaps`. The location is now a latitude / longitude pair, as in CSKD.
import { parseCoordinates, type Coordinates } from "@/lib/coordinates"

const PATTERNS = [
  /[?&](?:query|q|ll)=(-?\d+(?:\.\d+)?)(?:%2C|,)(-?\d+(?:\.\d+)?)/i,
  /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/,
  /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/,
]

/** Coordinates carried by a full Google Maps link; null for short links. */
export function coordinatesFromLink(link: string): Coordinates | null {
  for (const pattern of PATTERNS) {
    const match = link.match(pattern)
    if (!match) continue
    const parsed = parseCoordinates(`${match[1]}, ${match[2]}`)
    if ("point" in parsed) return parsed.point
  }
  return null
}
