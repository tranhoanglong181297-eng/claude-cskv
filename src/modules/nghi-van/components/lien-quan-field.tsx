"use client"

import { useEffect, useState } from "react"
import { ChevronsUpDown, Plus, X } from "lucide-react"

import type { CustomFieldProps } from "@/components/records/record-form-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { khuPhoLabel } from "@/config/khu-pho"
import { getErrorMessage } from "@/lib/api/client"
import { doiTuongService } from "@/modules/doi-tuong/services/doi-tuong-services"
import type { DoiTuong } from "@/modules/doi-tuong/services/types/doi-tuong-types"

import {
  TEN_LIEN_QUAN_MAX,
  type LienQuan,
} from "../services/types/nghi-van-types"
import { LienQuanBadge } from "./lien-quan-links"

/** Pick existing subjects and/or type the names of people not in that list. */
function LienQuanEditor({ id, label, value, onChange }: CustomFieldProps) {
  const items = value as unknown as LienQuan[]
  const [subjects, setSubjects] = useState<DoiTuong[] | null>(null)
  const [loadError, setLoadError] = useState("")
  const [name, setName] = useState("")

  useEffect(() => {
    doiTuongService
      .list()
      .then((result) => setSubjects(result.data))
      .catch((error) => setLoadError(getErrorMessage(error)))
  }, [])

  const update = (next: LienQuan[]) =>
    onChange(next as unknown as CustomFieldProps["value"])
  const isLinked = (subjectId: string) =>
    items.some((item) => item.doiTuongId === subjectId)

  function toggle(subject: DoiTuong) {
    update(
      isLinked(subject.id)
        ? items.filter((item) => item.doiTuongId !== subject.id)
        : [...items, { doiTuongId: subject.id, ten: subject.hoTen }]
    )
  }

  function addName() {
    const ten = name.trim()
    if (!ten) return
    update([...items, { doiTuongId: "", ten }])
    setName("")
  }

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {items.length > 0 ? (
        <div className="flex flex-wrap gap-1">
          {items.map((item, index) => (
            <Badge
              key={`${item.doiTuongId}-${item.ten}-${index}`}
              variant={item.doiTuongId ? "secondary" : "outline"}
              className="gap-1"
            >
              {item.ten}
              {item.daXoa ? " (đã xóa)" : ""}
              <button
                type="button"
                className="cursor-pointer"
                aria-label={`Bỏ ${item.ten}`}
                onClick={() => update(items.filter((_, i) => i !== index))}
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      ) : null}

      <Popover modal>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            className="w-full justify-between font-normal"
          >
            Chọn từ danh sách đối tượng
            <ChevronsUpDown className="h-4 w-4 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-(--radix-popover-trigger-width) p-0"
        >
          <Command>
            <CommandInput placeholder="Tìm theo tên đối tượng..." />
            <CommandList>
              <CommandEmpty>
                {loadError ||
                  (subjects ? "Không tìm thấy đối tượng." : "Đang tải...")}
              </CommandEmpty>
              <CommandGroup>
                {subjects?.map((subject) => (
                  <CommandItem
                    key={subject.id}
                    value={subject.id}
                    keywords={[subject.hoTen, subject.tenGoiKhac ?? ""]}
                    onSelect={() => toggle(subject)}
                  >
                    <Checkbox
                      checked={isLinked(subject.id)}
                      aria-hidden
                      tabIndex={-1}
                      className="pointer-events-none"
                    />
                    <span>
                      {subject.hoTen}
                      <span className="text-muted-foreground">
                        {" "}
                        · {subject.namSinh} · {khuPhoLabel(subject.khuPho)}
                      </span>
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      <div className="flex gap-2">
        <Input
          value={name}
          maxLength={TEN_LIEN_QUAN_MAX}
          placeholder="Tên người chưa có trong danh sách"
          aria-label="Tên người chưa có trong danh sách"
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return
            event.preventDefault()
            addName()
          }}
          // A typed name is not lost when the user goes straight to "Lưu".
          onBlur={addName}
        />
        <Button type="button" variant="outline" onClick={addName}>
          <Plus className="h-4 w-4" />
          Thêm tên
        </Button>
      </div>
    </div>
  )
}

export function LienQuanField(props: CustomFieldProps) {
  if (!props.viewing) return <LienQuanEditor {...props} />
  const items = props.value as unknown as LienQuan[]
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{props.label}</p>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">—</p>
      ) : (
        <div className="flex flex-wrap gap-1">
          {items.map((item, index) => (
            <LienQuanBadge key={index} item={item} />
          ))}
        </div>
      )}
    </div>
  )
}
