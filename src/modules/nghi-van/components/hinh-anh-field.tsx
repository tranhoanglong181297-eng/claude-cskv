"use client"

import type { CustomFieldProps } from "@/components/records/record-form-dialog"
import { ImagesField, ImagesView } from "@/components/records/images-field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  HINH_ANH_MAX_BYTES,
  HINH_ANH_MAX_COUNT,
  HINH_ANH_SIZE_ERROR,
  HINH_ANH_TYPE_ERROR,
} from "@/lib/image-input"

/** Several photos, each with its own note. Value: a list of { anh, ghiChu }. */
export function HinhAnhField({
  id,
  label,
  value,
  viewing,
  canEdit,
  record,
  onChange,
  onError,
}: CustomFieldProps) {
  const images = value.map((item) => item.anh)
  const savedSrc = (imageId: string) =>
    `/api/nghi-van/${record.id}/hinh-anh/${imageId}`

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {viewing ? (
        canEdit ? (
          <ImagesView
            label={label}
            values={images}
            savedSrc={savedSrc}
            renderBelow={(index) =>
              value[index].ghiChu ? (
                <p className="text-xs break-words">{value[index].ghiChu}</p>
              ) : null
            }
          />
        ) : (
          <Input id={id} readOnly value="Chỉ quản trị viên được xem" />
        )
      ) : (
        <ImagesField
          id={id}
          label={label}
          values={images}
          savedSrc={savedSrc}
          maxBytes={HINH_ANH_MAX_BYTES}
          maxCount={HINH_ANH_MAX_COUNT}
          typeError={HINH_ANH_TYPE_ERROR}
          sizeError={HINH_ANH_SIZE_ERROR}
          onError={onError}
          onChange={(next) =>
            // A photo keeps its note when others are added or removed.
            onChange(
              next.map(
                (anh) =>
                  value.find((item) => item.anh === anh) ?? { anh, ghiChu: "" }
              )
            )
          }
          renderBelow={(index) => (
            <Input
              value={value[index].ghiChu}
              maxLength={300}
              placeholder="Ghi chú ảnh"
              aria-label={`Ghi chú ảnh ${index + 1}`}
              className="h-8 text-xs"
              onChange={(event) =>
                onChange(
                  value.map((item, i) =>
                    i === index
                      ? { ...item, ghiChu: event.target.value }
                      : item
                  )
                )
              }
            />
          )}
        />
      )}
    </div>
  )
}
