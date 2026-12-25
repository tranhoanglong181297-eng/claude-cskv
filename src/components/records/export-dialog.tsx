"use client"

import { useEffect, useState } from "react"
import type { Table } from "@tanstack/react-table"
import { Download } from "lucide-react"
import { toast } from "sonner"

import { usePreferenceStore } from "@/components/preferences/preferences-provider"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { api, getErrorMessage } from "@/lib/api/client"
import type { ApiResponseBody } from "@/lib/api/route-helpers"
import type { ExportField } from "@/lib/excel/export"
import { orderByColumns, sortAllRows } from "@/lib/export-selection"

type Scope = "selected" | "filtered" | "all"

interface ExportProps<TData> {
  table: Table<TData>
  /** e.g. "/api/doi-tuong" */
  apiUrl: string
  /** The sub-section the list is filtered on, if it has its own file. */
  section?: string
  sectionColumnId?: string
}

/** "Xuất dữ liệu": the one export entry point of every record list. */
export function ExportButton<TData extends { id: string }>(
  props: ExportProps<TData>
) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="cursor-pointer"
        onClick={() => setOpen(true)}
      >
        <Download className="h-4 w-4" />
        <span className="hidden lg:block">Xuất dữ liệu</span>
      </Button>
      {open ? <ExportDialog {...props} onClose={() => setOpen(false)} /> : null}
    </>
  )
}

function ExportDialog<TData extends { id: string }>({
  table,
  apiUrl,
  section,
  sectionColumnId,
  onClose,
}: ExportProps<TData> & { onClose: () => void }) {
  const store = usePreferenceStore()
  const moduleName = apiUrl.split("/").pop()!
  const preferenceKey = `export-${moduleName}`

  const all = sortAllRows(table)
  const selected = all.filter((row) => row.getIsSelected())
  const filtered = table.getPrePaginationRowModel().rows

  const [scope, setScope] = useState<Scope>(() =>
    selected.length > 0 ? "selected" : "filtered"
  )
  const rows = { selected, filtered, all }[scope]

  // A sub-section has its own columns; they apply only when every chosen
  // record belongs to it.
  const sheet =
    section &&
    sectionColumnId &&
    rows.every((row) =>
      [row.getValue(sectionColumnId)].flat().includes(section)
    )
      ? section
      : undefined
  const url = sheet ? `${apiUrl}/excel/${sheet}/export` : `${apiUrl}/export`
  const sheetKey = sheet ?? "all"

  const [loaded, setLoaded] = useState<{
    url: string
    fields?: ExportField[]
    error?: string
  }>()
  useEffect(() => {
    let cancelled = false
    api
      .get<ExportField[]>(url)
      .then((result) => {
        if (!cancelled) setLoaded({ url, fields: result.data })
      })
      .catch((error) => {
        if (!cancelled) setLoaded({ url, error: getErrorMessage(error) })
      })
    return () => {
      cancelled = true
    }
  }, [url])
  const current = loaded?.url === url ? loaded : undefined
  const fields = orderByColumns(
    current?.fields ?? [],
    table.getAllLeafColumns().map((column) => column.id)
  )

  // The last choice of each file, per user.
  const [choices, setChoices] = useState(
    () => (store.get(preferenceKey) ?? {}) as Record<string, unknown>
  )
  const saved = choices[sheetKey]
  const known = Array.isArray(saved)
    ? fields.filter((field) => saved.includes(field.key))
    : []
  // Nothing saved, or none of the saved fields exists any more: take all.
  const useAll =
    !Array.isArray(saved) || (saved.length > 0 && known.length === 0)
  const checked = new Set((useAll ? fields : known).map((field) => field.key))
  // Always in table order, however the boxes were ticked.
  const chosen = fields.filter((field) => checked.has(field.key))

  function choose(keys: string[]) {
    setChoices({ ...choices, [sheetKey]: keys })
    store.patch(preferenceKey, { [sheetKey]: keys })
  }

  const toggle = (keys: string[], on: boolean) =>
    choose(
      on
        ? [...new Set([...checked, ...keys])]
        : [...checked].filter((key) => !keys.includes(key))
    )

  const groups = new Map<string, ExportField[]>()
  for (const field of fields) {
    const name = field.group ?? ""
    groups.set(name, [...(groups.get(name) ?? []), field])
  }

  const [busy, setBusy] = useState(false)

  async function handleExport() {
    setBusy(true)
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ids: rows.map((row) => row.original.id),
          fields: chosen.map((field) => field.key),
        }),
      })
      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as ApiResponseBody | null
        toast.error(body?.message ?? "Không xuất được tệp Excel")
        return
      }
      const link = document.createElement("a")
      link.href = URL.createObjectURL(await response.blob())
      link.download = `${moduleName}${sheet ? `-${sheet.replace(/_/g, "-")}` : ""}.xlsx`
      link.click()
      URL.revokeObjectURL(link.href)
      onClose()
    } catch {
      toast.error("Không thể kết nối máy chủ. Vui lòng kiểm tra mạng.")
    } finally {
      setBusy(false)
    }
  }

  const scopes: { value: Scope; label: string; count: number }[] = [
    { value: "selected", label: "Bản ghi đã chọn", count: selected.length },
    { value: "filtered", label: "Theo bộ lọc hiện tại", count: filtered.length },
    { value: "all", label: "Toàn bộ dữ liệu", count: all.length },
  ]

  return (
    <Dialog open onOpenChange={(open) => (open || busy ? null : onClose())}>
      <DialogContent className="flex max-h-[90vh] flex-col sm:max-w-[640px]">
        <DialogHeader>
          <DialogTitle>Xuất dữ liệu</DialogTitle>
          <DialogDescription>
            Chọn bản ghi và các trường cần đưa vào tệp Excel (.xlsx).
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 space-y-4 overflow-y-auto">
          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-semibold">Bản ghi</legend>
            <RadioGroup
              value={scope}
              onValueChange={(value) => setScope(value as Scope)}
            >
              {scopes.map((option) => (
                <Label key={option.value} className="cursor-pointer font-normal">
                  <RadioGroupItem
                    value={option.value}
                    disabled={option.count === 0}
                  />
                  {option.label} ({option.count})
                </Label>
              ))}
            </RadioGroup>
          </fieldset>

          <fieldset className="space-y-3">
            <legend className="mb-2 text-sm font-semibold">
              Trường dữ liệu
            </legend>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="cursor-pointer"
                disabled={fields.length === 0}
                onClick={() => choose(fields.map((field) => field.key))}
              >
                Chọn tất cả
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="cursor-pointer"
                disabled={fields.length === 0}
                onClick={() => choose([])}
              >
                Bỏ chọn tất cả
              </Button>
            </div>

            {current?.error ? (
              <p role="alert" className="text-sm text-destructive">
                {current.error}
              </p>
            ) : !current ? (
              <p className="text-sm text-muted-foreground">
                Đang tải danh sách trường...
              </p>
            ) : (
              [...groups].map(([group, items]) => (
                <div key={group} className="space-y-2">
                  {group ? (
                    <p className="text-sm font-medium text-muted-foreground">
                      {group}
                    </p>
                  ) : null}
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {items.map((field) => (
                      <Label
                        key={field.key}
                        className="cursor-pointer font-normal"
                      >
                        <Checkbox
                          checked={checked.has(field.key)}
                          onCheckedChange={(value) =>
                            toggle([field.key], !!value)
                          }
                        />
                        {field.label}
                      </Label>
                    ))}
                  </div>
                </div>
              ))
            )}
          </fieldset>
        </div>

        <p role="status" className="text-sm font-medium">
          Sẽ xuất {rows.length} bản ghi, {chosen.length} trường.
        </p>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={busy}
          >
            Hủy
          </Button>
          <Button
            type="button"
            onClick={handleExport}
            disabled={busy || rows.length === 0 || chosen.length === 0}
          >
            {busy ? "Đang xuất..." : "Xuất dữ liệu"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
