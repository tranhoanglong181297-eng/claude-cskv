import { z } from "zod"

export type Coordinates = { lat: number; lng: number }

export const COORDINATES_FORMAT_ERROR =
  'Tọa độ không đúng định dạng "vĩ độ, kinh độ", ví dụ: 11.653000, 106.606000'
export const LATITUDE_ERROR = "Vĩ độ phải nằm trong khoảng -90 đến 90"
export const LONGITUDE_ERROR = "Kinh độ phải nằm trong khoảng -180 đến 180"

// "latitude, longitude" as copied from Google Maps, optionally in parentheses.
const PATTERN =
  /^\(?\s*([+-]?\d{1,3}(?:\.\d+)?)\s*,\s*([+-]?\d{1,3}(?:\.\d+)?)\s*\)?$/

/** 7 decimals is about 1 cm, more than any marker needs. */
const round = (value: number) => Math.round(value * 1e7) / 1e7

/** Parse a non-empty coordinate string. */
export function parseCoordinates(
  text: string
): { point: Coordinates } | { error: string } {
  const match = text.trim().match(PATTERN)
  if (!match) return { error: COORDINATES_FORMAT_ERROR }
  const lat = Number(match[1])
  const lng = Number(match[2])
  if (Math.abs(lat) > 90) return { error: LATITUDE_ERROR }
  if (Math.abs(lng) > 180) return { error: LONGITUDE_ERROR }
  return { point: { lat: round(lat), lng: round(lng) } }
}

export const formatCoordinates = ({ lat, lng }: Coordinates) =>
  `${round(lat)}, ${round(lng)}`

/** Link that carries the coordinates and nothing else. */
export const googleMapsUrl = (point: Coordinates) =>
  `https://www.google.com/maps/search/?api=1&query=${point.lat}%2C${point.lng}`

/** Record fields of a map location. Both set or both null. */
export const locationShape = {
  viDo: z
    .number({ error: LATITUDE_ERROR })
    .min(-90, LATITUDE_ERROR)
    .max(90, LATITUDE_ERROR)
    .nullable()
    .optional(),
  kinhDo: z
    .number({ error: LONGITUDE_ERROR })
    .min(-180, LONGITUDE_ERROR)
    .max(180, LONGITUDE_ERROR)
    .nullable()
    .optional(),
}

export const HALF_LOCATION_ERROR = "Vị trí phải có cả vĩ độ và kinh độ"

/** A location is a pair: one coordinate without the other is meaningless. */
export function hasHalfLocation({
  viDo,
  kinhDo,
}: {
  viDo?: number | null
  kinhDo?: number | null
}): boolean {
  return (viDo == null) !== (kinhDo == null)
}
