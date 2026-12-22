"use client"

import { useEffect, useEffectEvent, useRef, useState } from "react"
import { Trash2, Upload, UserRound } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

/** Accepted types and the bytes each file must start with. */
export const SIGNATURES: Record<string, number[]> = {
  "image/png": [0x89, 0x50, 0x4e, 0x47],
  "image/jpeg": [0xff, 0xd8, 0xff],
}

/** 3:4 portrait frame, 120×160px. */
const FRAME = "h-40 w-[120px] overflow-hidden rounded-md border"
const PLACEHOLDER = cn(
  FRAME,
  "flex flex-col items-center justify-center gap-2 border-dashed bg-muted/50 p-2 text-center text-xs text-muted-foreground"
)

/** Read-only portrait; clicking it opens a larger preview. */
export function ImageView({
  id,
  src,
  alt,
  emptyText = "Chưa có ảnh",
}: {
  id: string
  /** Undefined shows a placeholder with `emptyText`. */
  src?: string
  alt: string
  emptyText?: string
}) {
  // Remembered per URL, so a replaced image is tried again.
  const [failedSrc, setFailedSrc] = useState<string>()

  if (!src || src === failedSrc) {
    return (
      <div id={id} className={PLACEHOLDER}>
        <UserRound className="h-10 w-10" aria-hidden />
        {emptyText}
      </div>
    )
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          id={id}
          type="button"
          aria-label="Xem ảnh lớn"
          className={cn(
            FRAME,
            "block cursor-zoom-in focus-visible:outline-2 focus-visible:outline-ring"
          )}
        >
          {/* Plain img: the source is a session-protected route. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={alt}
            className="h-full w-full object-cover"
            onError={() => setFailedSrc(src)}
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
  )
}

interface ImageFieldProps {
  id: string
  /** "" = no image, a data URL = newly picked file, otherwise the saved id. */
  value: string
  /** URL that serves the saved image. */
  savedSrc?: string
  maxBytes?: number
  typeError?: string
  sizeError?: string
  /** Also accept Ctrl+V while the field is shown. */
  pasteable?: boolean
  onChange: (value: string) => void
  onError: (message: string) => void
}

/** PNG/JPG picker with portrait preview. The server validates the file again. */
export function ImageField({
  id,
  value,
  savedSrc,
  maxBytes = 2 * 1024 * 1024,
  typeError = "Chỉ chấp nhận ảnh định dạng PNG hoặc JPG",
  sizeError = "Dung lượng ảnh quá lớn",
  pasteable,
  onChange,
  onError,
}: ImageFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const src = value.startsWith("data:") ? value : value ? savedSrc : undefined
  const openPicker = () => inputRef.current?.click()
  const [failedSrc, setFailedSrc] = useState<string>()

  async function handleFile(file: File) {
    // file.type only reflects the extension, so also read the PNG signature.
    const head = new Uint8Array(await file.slice(0, 4).arrayBuffer())
    const isAllowed = SIGNATURES[file.type]?.every(
      (byte, index) => head[index] === byte
    )
    if (!isAllowed) return onError(typeError)
    if (file.size > maxBytes) return onError(sizeError)

    const reader = new FileReader()
    reader.onload = () => onChange(String(reader.result))
    reader.onerror = () => onError("Không đọc được tệp ảnh")
    reader.readAsDataURL(file)
  }

  const handlePaste = useEffectEvent((event: ClipboardEvent) => {
    const data = event.clipboardData
    const file = Array.from(data?.files ?? []).find((item) =>
      item.type.startsWith("image/")
    )
    if (!file) return
    // Office apps put a picture next to copied text: leave that to the inputs.
    const inTextInput =
      event.target instanceof HTMLInputElement ||
      event.target instanceof HTMLTextAreaElement
    if (inTextInput && data?.types.includes("text/plain")) return
    event.preventDefault()
    void handleFile(file)
  })

  useEffect(() => {
    if (!pasteable) return
    const listener = (event: ClipboardEvent) => handlePaste(event)
    document.addEventListener("paste", listener)
    return () => document.removeEventListener("paste", listener)
  }, [pasteable])

  return (
    <div className="w-[120px] space-y-2">
      {src && src === failedSrc ? (
        <div className={PLACEHOLDER}>
          <UserRound className="h-10 w-10" aria-hidden />
          Không tải được ảnh
        </div>
      ) : src ? (
        <div className={FRAME}>
          {/* Plain img: the source is a data URL or a session-protected route. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt="Xem trước hình ảnh"
            className="h-full w-full object-cover"
            onError={() => setFailedSrc(src)}
          />
        </div>
      ) : (
        <div className={PLACEHOLDER}>
          <UserRound className="h-10 w-10" aria-hidden />
          <Button
            id={id}
            type="button"
            variant="outline"
            size="sm"
            onClick={openPicker}
          >
            <Upload className="h-4 w-4" />
            Nạp ảnh
          </Button>
        </div>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0]
          // Allow picking the same file again.
          event.target.value = ""
          if (file) void handleFile(file)
        }}
      />
      {src ? (
        <div className="flex flex-col gap-1">
          <Button
            id={id}
            type="button"
            variant="outline"
            size="sm"
            onClick={openPicker}
          >
            <Upload className="h-4 w-4" />
            Thay ảnh
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onChange("")}
          >
            <Trash2 className="h-4 w-4" />
            Xóa ảnh
          </Button>
        </div>
      ) : null}
      <p className="text-xs text-muted-foreground">
        PNG hoặc JPG, tối đa 2 MB.
        {pasteable ? " Có thể dán ảnh bằng Ctrl+V." : ""}
      </p>
    </div>
  )
}
