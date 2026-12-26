"use client"

import type { CustomFieldProps } from "@/components/records/record-form-dialog"
import { ImagesField, ImagesView } from "@/components/records/images-field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { formatDate } from "@/lib/format"
import {
  HINH_ANH_MAX_BYTES,
  HINH_ANH_MAX_COUNT,
  HINH_ANH_SIZE_ERROR,
  HINH_ANH_TYPE_ERROR,
} from "@/lib/image-input"

const DETAILS = [
  { name: "ghiChu", label: "Chú thích", type: "text", maxLength: 300 },
  { name: "ngay", label: "Ngày chụp", type: "date" },
  { name: "nguon", label: "Nguồn", type: "text", maxLength: 200 },
] as const

/** Photos, each with a caption, date and source. */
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
    `/api/pandora/${record.id}/hinh-anh/${imageId}`

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {!viewing ? (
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
            // A photo keeps its details when others are added or removed.
            onChange(
              next.map(
                (anh) => value.find((item) => item.anh === anh) ?? { anh }
              )
            )
          }
          renderBelow={(index) =>
            DETAILS.map(({ name, label: detail, ...input }) => (
              <Input
                key={name}
                {...input}
                value={value[index][name] ?? ""}
                placeholder={detail}
                title={detail}
                aria-label={`${detail} ảnh ${index + 1}`}
                className="h-8 text-xs"
                onChange={(event) =>
                  onChange(
                    value.map((item, i) =>
                      i === index
                        ? { ...item, [name]: event.target.value }
                        : item
                    )
                  )
                }
              />
            ))
          }
        />
      ) : canEdit ? (
        <ImagesView
          label={label}
          values={images}
          savedSrc={savedSrc}
          renderBelow={(index) =>
            DETAILS.map(({ name, label: detail }) => {
              const text = value[index][name]
              return text ? (
                <p key={name} className="text-xs break-words">
                  <span className="text-muted-foreground">{detail}: </span>
                  {name === "ngay" ? formatDate(text) : text}
                </p>
              ) : null
            })
          }
        />
      ) : (
        <Input id={id} readOnly value="Chỉ quản trị viên được xem" />
      )}
    </div>
  )
}
