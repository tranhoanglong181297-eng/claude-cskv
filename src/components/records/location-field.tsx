"use client"

import { useState } from "react"
import { ExternalLink, MapPin, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  formatCoordinates,
  googleMapsUrl,
  parseCoordinates,
} from "@/lib/coordinates"

import { MapPickerDialog } from "./map-picker-dialog"

const HAS_MAPS_KEY = Boolean(process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY)

interface LocationFieldProps {
  id: string
  /** Raw text of the coordinate input; "" = no location. */
  value: string
  invalid?: boolean
  onChange: (value: string) => void
}

/** Optional location: pick on Google Maps or paste "latitude, longitude". */
export function LocationField({
  id,
  value,
  invalid,
  onChange,
}: LocationFieldProps) {
  const [picking, setPicking] = useState(false)
  const parsed = value.trim() ? parseCoordinates(value) : null
  const point = parsed && "point" in parsed ? parsed.point : null

  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={!HAS_MAPS_KEY}
        onClick={() => setPicking(true)}
      >
        <MapPin className="h-4 w-4" />
        Chọn trên bản đồ
      </Button>
      {HAS_MAPS_KEY ? null : (
        <p className="text-xs text-muted-foreground">
          Chưa cấu hình khóa Google Maps. Bạn vẫn có thể dán tọa độ bên dưới.
        </p>
      )}

      <Label htmlFor={id} className="font-normal">
        Tọa độ
      </Label>
      <Input
        id={id}
        value={value}
        placeholder="vĩ độ, kinh độ — ví dụ: 11.653000, 106.606000"
        autoComplete="off"
        aria-invalid={invalid}
        onChange={(event) => onChange(event.target.value)}
      />

      {value ? (
        <div className="flex flex-wrap gap-2">
          {point ? (
            <Button asChild variant="link" size="sm" className="px-0">
              <a
                href={googleMapsUrl(point)}
                target="_blank"
                rel="noopener noreferrer"
                referrerPolicy="no-referrer"
              >
                <ExternalLink className="h-4 w-4" />
                Mở trên Google Maps
              </a>
            </Button>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onChange("")}
          >
            <Trash2 className="h-4 w-4" />
            Xóa vị trí
          </Button>
        </div>
      ) : null}

      {picking ? (
        <MapPickerDialog
          initialPoint={point}
          onConfirm={(next) => {
            onChange(formatCoordinates(next))
            setPicking(false)
          }}
          onClose={() => setPicking(false)}
        />
      ) : null}
    </div>
  )
}
