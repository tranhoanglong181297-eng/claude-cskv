"use client"

import { useRef, useState } from "react"
import { ImageIcon, Trash2, Upload } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

import { SIGNATURES } from "./image-field"

const THUMB = "relative h-24 w-24 overflow-hidden rounded-md border bg-muted/30"

/** Saved ids load from the session-protected route; new uploads are data URLs. */
const toSrc = (value: string, savedSrc: (id: string) => string) =>
  value.startsWith("data:") ? value : savedSrc(value)

/** Thumbnail that opens a larger preview. */
function Thumbnail({
  src,
  alt,
  onRemove,
}: {
  src: string
  alt: string
  onRemove?: () => void
}) {
  const [failed, setFailed] = useState(false)

  return (
    <div className={THUMB}>
      {failed ? (
        <div className="flex h-full w-full flex-col items-center justify-center gap-1 p-1 text-center text-xs text-muted-foreground">
          <ImageIcon className="h-6 w-6" aria-hidden />
          Không tải được ảnh
        </div>
      ) : (
        <Dialog>
          <DialogTrigger asChild>
            <button
              type="button"
              aria-label="Xem ảnh lớn"
              className="block h-full w-full cursor-zoom-in focus-visible:outline-2 focus-visible:outline-ring"
            >
              {/* Plain img: the source is a data URL or a protected route. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                alt={alt}
                className="h-full w-full object-cover"
                onError={() => setFailed(true)}
              />
            </button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-2xl">
            <DialogTitle>{alt}</DialogTitle>
            <DialogDescription className="sr-only">Ảnh phóng to.</DialogDescription>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt={alt}
              className="mx-auto max-h-[75vh] max-w-full object-contain"
            />
          </DialogContent>
        </Dialog>
      )}
      {onRemove ? (
        <Button
          type="button"
          variant="secondary"
          size="icon"
          className="absolute top-1 right-1 h-6 w-6"
          onClick={onRemove}
          aria-label="Xóa ảnh"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      ) : null}
    </div>
  )
}

/** Read-only list of photos. */
export function ImagesView({
  label,
  values,
  savedSrc,
  renderBelow,
}: {
  label: string
  values: string[]
  savedSrc: (id: string) => string
  /** Extra content under each photo, e.g. its note. */
  renderBelow?: (index: number) => React.ReactNode
}) {
  if (values.length === 0) {
    return <p className="text-sm text-muted-foreground">Chưa có ảnh</p>
  }
  return (
    <div className="flex flex-wrap gap-2">
      {values.map((value, index) => (
        <div key={value} className={cn("space-y-1", renderBelow && "w-44")}>
          <Thumbnail
            src={toSrc(value, savedSrc)}
            alt={`${label} ${index + 1}`}
          />
          {renderBelow?.(index)}
        </div>
      ))}
    </div>
  )
}

interface ImagesFieldProps {
  id: string
  label: string
  /** Saved ids and newly picked data URLs, in order. */
  values: string[]
  savedSrc: (id: string) => string
  maxBytes: number
  maxCount: number
  typeError: string
  sizeError: string
  onChange: (values: string[]) => void
  onError: (message: string) => void
  /** Extra content under each photo, e.g. its note input. */
  renderBelow?: (index: number) => React.ReactNode
}

/** Multiple PNG/JPG picker with previews and per-photo delete. */
export function ImagesField({
  id,
  label,
  values,
  savedSrc,
  maxBytes,
  maxCount,
  typeError,
  sizeError,
  onChange,
  onError,
  renderBelow,
}: ImagesFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  function readFile(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => reject(new Error("Không đọc được tệp ảnh"))
      reader.readAsDataURL(file)
    })
  }

  async function handleFiles(files: File[]) {
    if (values.length + files.length > maxCount) {
      return onError(`Tối đa ${maxCount} hình ảnh`)
    }
    const added: string[] = []
    for (const file of files) {
      // file.type only reflects the extension, so also read the signature.
      const head = new Uint8Array(await file.slice(0, 4).arrayBuffer())
      const isAllowed = SIGNATURES[file.type]?.every(
        (byte, index) => head[index] === byte
      )
      if (!isAllowed) return onError(`${file.name}: ${typeError}`)
      if (file.size > maxBytes) return onError(`${file.name}: ${sizeError}`)
      try {
        added.push(await readFile(file))
      } catch (error) {
        return onError((error as Error).message)
      }
    }
    onError("")
    onChange([...values, ...added])
  }

  return (
    <div className="space-y-2">
      <div className={cn("flex flex-wrap gap-2", values.length === 0 && "hidden")}>
        {values.map((value, index) => (
          <div
            key={value.slice(0, 80) + index}
            className={cn("space-y-1", renderBelow && "w-44")}
          >
            <Thumbnail
              src={toSrc(value, savedSrc)}
              alt={`${label} ${index + 1}`}
              onRemove={() => onChange(values.filter((_, i) => i !== index))}
            />
            {renderBelow?.(index)}
          </div>
        ))}
      </div>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept="image/png,image/jpeg"
        className="hidden"
        onChange={(event) => {
          const files = Array.from(event.target.files ?? [])
          // Allow picking the same file again.
          event.target.value = ""
          if (files.length > 0) void handleFiles(files)
        }}
      />
      <Button
        id={id}
        type="button"
        variant="outline"
        size="sm"
        disabled={values.length >= maxCount}
        onClick={() => inputRef.current?.click()}
      >
        <Upload className="h-4 w-4" />
        Thêm ảnh
      </Button>
      <p className="text-xs text-muted-foreground">
        PNG hoặc JPG, tối đa {maxBytes / 1024 / 1024} MB mỗi ảnh, tối đa{" "}
        {maxCount} ảnh ({values.length}/{maxCount}).
      </p>
    </div>
  )
}
