"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useSearchParams } from "next/navigation"
import { useSession } from "next-auth/react"
import type {
  ColumnDef,
  ColumnFiltersState,
  SortingState,
  Table,
  VisibilityState,
} from "@tanstack/react-table"
import { flexRender } from "@tanstack/react-table"
import { MoreHorizontal, Plus } from "lucide-react"
import { toast } from "sonner"
import type { z } from "zod"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { DataTable } from "@/components/data-table/data-table"
import {
  DataTableToolbar,
  type SearchFilter,
  type SelectFilter,
} from "@/components/data-table/toolbar"
import { ApiError, getErrorMessage, type ApiResult } from "@/lib/api/client"
import type { RecordService } from "@/lib/api/record-service"
import type { FilterSpec } from "@/lib/preferences/table-state"
import { hasAdminAccess } from "@/lib/auth/permissions"

import { ConfirmDialog } from "./confirm-dialog"
import { ExcelActions } from "./excel-actions"
import { ExportButton } from "./export-dialog"
import { SectionExcelActions } from "./section-excel-actions"
import { NameButton } from "./name-button"
import { RecordFormDialog, type FormField } from "./record-form-dialog"

export interface RecordPageProps<
  T extends { id: string },
  TInput,
  TRow extends T = T,
> {
  title: string
  description: string
  /** Lower-case noun used in buttons and messages, e.g. "đối tượng". */
  noun: string
  service: RecordService<T, TInput>
  /** API base of the list; enables Excel import and "Xuất dữ liệu" for admins.
   * Omit for a module without Excel. */
  excelUrl?: string
  /** Column holding the sub-section; filtering on it switches to that
   * sub-section's own Excel file. */
  excelSectionColumn?: string
  schema: z.ZodType<TInput>
  fields: FormField[]
  defaultValues: Record<string, unknown>
  columns: ColumnDef<TRow>[]
  /** Derive table rows (extra computed properties) from the records. */
  toRows: (records: T[]) => TRow[]
  /** Shown above the table once the records are loaded. */
  summary?: (rows: TRow[]) => React.ReactNode
  filters: (rows: TRow[]) => SelectFilter[]
  search?: SearchFilter
  /** Saves this page's table view per user, e.g. "table-doi-tuong". */
  persistKey: string
  /** Filters applied until the user chooses otherwise. */
  defaultFilters?: ColumnFiltersState
  initialVisibility?: VisibilityState
  initialSorting?: SortingState
  /** Only admins may add / edit. Delete and Excel are always admin only.
   * The API enforces this too. */
  adminOnlyWrite?: boolean
  /** The list holds only the user's own records: every user may add, edit,
   * delete, import and export. */
  ownRecords?: boolean
  /** Extra buttons in the toolbar, before the Excel ones. */
  toolbarActions?: React.ReactNode
  /** Extra classes of the form dialog, e.g. a larger width. */
  dialogClassName?: string
  recordLabel: (record: T) => string
  /** Records for which this is false offer no "Sửa" (default: all do). */
  isEditable?: (record: T) => boolean
  /** Make one column open the record read-only in the form dialog. */
  view?: { columnId: string; title: string }
  /** Extra classes for a table row, e.g. to highlight it. */
  rowClassName?: (record: TRow) => string | undefined
  /** Also offer "Xem chi tiết" in the row menu (needs `view`). */
  viewInMenu?: boolean
  /** Wording of the dialog shown when the server asks to confirm a save
   * (default: replacing existing figures). */
  duplicateConfirm?: { title: string; confirmLabel: string; declined: string }
  /** Extra buttons in the read-only dialog (needs `view`). `reload`
   * refreshes the list; `close` closes the dialog. */
  viewActions?: (
    record: T,
    helpers: { reload: () => Promise<void>; close: () => void }
  ) => React.ReactNode
}

export function RecordPage<
  T extends { id: string },
  TInput,
  TRow extends T = T,
>({
  title,
  description,
  noun,
  service,
  excelUrl,
  excelSectionColumn,
  schema,
  fields,
  defaultValues,
  columns,
  toRows,
  summary,
  filters,
  search,
  persistKey,
  defaultFilters,
  initialVisibility,
  initialSorting,
  adminOnlyWrite,
  ownRecords,
  toolbarActions,
  dialogClassName,
  recordLabel,
  isEditable,
  view,
  rowClassName,
  viewInMenu,
  duplicateConfirm,
  viewActions,
}: RecordPageProps<T, TInput, TRow>) {
  const { data: session } = useSession()
  const canManage = ownRecords || hasAdminAccess(session?.user)
  const canWrite = !adminOnlyWrite || canManage

  const [records, setRecords] = useState<T[]>([])
  const [mode, setMode] = useState<ApiResult<unknown>["mode"]>()
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [dialog, setDialog] = useState<{
    record: T | "new"
    viewing?: boolean
  } | null>(null)
  // Bumped when the table should go back to page 1; editing keeps the page.
  const [pageResetKey, setPageResetKey] = useState(0)
  const resetPage = () => setPageResetKey((key) => key + 1)
  const [deleting, setDeleting] = useState<T | null>(null)
  // A save waiting for the user to confirm replacing existing data.
  const [question, setQuestion] = useState<{
    message: string
    answer: (yes: boolean) => void
  } | null>(null)

  const load = useCallback(async () => {
    const result = await service.list()
    setRecords(result.data)
    setMode(result.mode)
  }, [service])

  // State is set in the promise callback, not in the effect body itself.
  useEffect(() => {
    service
      .list()
      .then((result) => {
        setRecords(result.data)
        setMode(result.mode)
        setLoadError(null)
      })
      .catch((error) => setLoadError(getErrorMessage(error)))
      .finally(() => setLoading(false))
  }, [service])

  // Errors are re-thrown so the dialog stays open and shows them.
  async function handleSubmit(input: TInput) {
    const target = dialog && dialog.record !== "new" ? dialog.record : null
    const save = (body: TInput) =>
      target ? service.update(target.id, body) : service.create(body)

    let result
    try {
      result = await save(input)
    } catch (error) {
      const message =
        error instanceof ApiError ? error.errors?._confirm?.[0] : undefined
      if (!message) throw error
      const yes = await new Promise<boolean>((answer) =>
        setQuestion({ message, answer })
      )
      if (!yes) throw new Error(
          duplicateConfirm?.declined ??
            "Chưa lưu. Số liệu hiện có được giữ nguyên."
        )
      result = await save({ ...input, overwrite: true })
    }
    toast.success(result.message)
    await load()
    if (!target) resetPage()
  }

  async function handleDelete(record: T) {
    try {
      const result = await service.remove(record.id)
      toast.success(result.message)
      await load()
      resetPage()
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  async function handleImported() {
    await load()
    resetPage()
  }

  // "?xem=<id>" (e.g. from a notification) opens that record read-only.
  const openId = useSearchParams().get("xem")
  // Handled once per link, so a list refresh never reopens the dialog.
  const handledOpenId = useRef<string | null>(null)
  useEffect(() => {
    if (!openId) {
      handledOpenId.current = null
      return
    }
    if (loading || !view || handledOpenId.current === openId) return
    handledOpenId.current = openId
    const record = records.find((item) => item.id === openId)
    if (record) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDialog({ record, viewing: true })
    } else if (!loadError) {
      toast.error(`Không tìm thấy ${noun}. Có thể đã bị xóa.`)
    }
    // Drop the parameter so that the same link works again later.
    const url = new URL(window.location.href)
    url.searchParams.delete("xem")
    window.history.replaceState(window.history.state, "", url)
  }, [openId, loading, view, records, loadError, noun])

  const rows = useMemo(() => toRows(records), [records, toRows])

  const selectFilters = filters(rows)
  const filterSpecs: FilterSpec[] = [
    ...selectFilters.map((filter) => ({
      id: filter.columnId,
      multiple: Boolean(filter.multiple),
      values: filter.options.map((option) => option.value),
      param: filter.param,
      transient: filter.transient,
    })),
    ...(search ? [{ id: search.columnId, search: true, transient: search.transient }] : []),
  ]

  const tableColumns = useMemo<ColumnDef<TRow>[]>(() => {
    const base = !view
      ? columns
      : columns.map((column): ColumnDef<TRow> => {
          const { accessorKey } = column as { accessorKey?: string }
          if (accessorKey !== view.columnId) return column
          return {
            ...column,
            cell: (context) => (
              <NameButton
                onClick={() =>
                  setDialog({ record: context.row.original, viewing: true })
                }
              >
                {flexRender(column.cell, context)}
              </NameButton>
            ),
          }
        })
    if (!canWrite) return base
    return [
      ...base,
      {
        id: "actions",
        enableHiding: false,
        cell: ({ row }) => (
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 cursor-pointer p-0">
                <MoreHorizontal />
                <span className="sr-only">Mở menu</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {viewInMenu && view ? (
                <DropdownMenuItem
                  onClick={() =>
                    setDialog({ record: row.original, viewing: true })
                  }
                >
                  Xem chi tiết
                </DropdownMenuItem>
              ) : null}
              {isEditable?.(row.original) === false ? null : (
                <DropdownMenuItem
                  onClick={() => setDialog({ record: row.original })}
                >
                  Sửa
                </DropdownMenuItem>
              )}
              {canManage ? (
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() => setDeleting(row.original)}
                >
                  Xóa
                </DropdownMenuItem>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ]
  }, [canWrite, canManage, columns, view, viewInMenu, isEditable])

  // The chosen sub-section. Only the form's own types have a file of their
  // own, not e.g. "unclassified".
  const sectionOf = (table: Table<TRow>) =>
    excelSectionColumn
      ? fields
          .find((field) => field.name === excelSectionColumn)
          ?.options?.find(
            (option) =>
              option.value ===
              table.getColumn(excelSectionColumn)?.getFilterValue()
          )?.value
      : undefined

  return (
    <>
      <div className="flex flex-col gap-2 px-4 lg:px-6">
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          {mode === "mock" ? (
            <Badge variant="outline">Đang dùng dữ liệu mẫu</Badge>
          ) : null}
        </div>
        <p className="text-muted-foreground">{description}</p>
        {loadError ? (
          <p className="text-sm text-destructive">{loadError}</p>
        ) : null}
      </div>

      {summary && !loading && !loadError ? (
        <div className="px-4 lg:px-6">{summary(rows)}</div>
      ) : null}

      <div className="px-4 lg:px-6">
        <Card>
          <CardContent>
            {loading ? (
              <p className="py-10 text-center text-muted-foreground">
                Đang tải dữ liệu...
              </p>
            ) : (
              <DataTable
                // Ticked rows are only used by the export.
                selectable={canManage && Boolean(excelUrl)}
                getRowId={(row) => row.id}
                // Without data, saved values cannot be checked.
                persistKey={loadError ? undefined : persistKey}
                filterSpecs={filterSpecs}
                defaultFilters={defaultFilters}
                data={rows}
                columns={tableColumns}
                pageResetKey={pageResetKey}
                rowClassName={rowClassName}
                initialVisibility={initialVisibility}
                initialSorting={initialSorting}
                toolbar={(table) => (
                  <DataTableToolbar
                    table={table}
                    filters={selectFilters}
                    search={search}
                    actions={
                      <>
                        {toolbarActions}
                        {canManage && excelUrl ? (
                          <>
                            <RecordExcelActions
                              apiUrl={excelUrl}
                              section={sectionOf(table)}
                              onImported={handleImported}
                            />
                            <ExportButton
                              table={table}
                              apiUrl={excelUrl}
                              section={sectionOf(table)}
                              sectionColumnId={excelSectionColumn}
                            />
                          </>
                        ) : null}
                        {canWrite ? (
                          <Button
                            size="sm"
                            className="cursor-pointer"
                            onClick={() => setDialog({ record: "new" })}
                          >
                            <Plus className="h-4 w-4" />
                            Thêm {noun}
                          </Button>
                        ) : null}
                      </>
                    }
                  />
                )}
              />
            )}
          </CardContent>
        </Card>
      </div>

      {dialog ? (
        <RecordFormDialog
          title={dialog.record === "new" ? `Thêm ${noun}` : `Sửa ${noun}`}
          viewTitle={dialog.viewing ? view?.title : undefined}
          canEdit={canWrite}
          locked={
            dialog.record !== "new" && isEditable?.(dialog.record) === false
          }
          className={dialogClassName}
          fields={fields}
          schema={schema}
          initialValues={
            dialog.record === "new"
              ? defaultValues
              : (dialog.record as unknown as Record<string, unknown>)
          }
          onSubmit={handleSubmit}
          onClose={() => setDialog(null)}
          extraActions={
            dialog.viewing && dialog.record !== "new"
              ? viewActions?.(dialog.record, {
                  reload: load,
                  close: () => setDialog(null),
                })
              : undefined
          }
        />
      ) : null}

      {question ? (
        <ConfirmDialog
          title={duplicateConfirm?.title ?? "Cập nhật số liệu đã có?"}
          description={question.message}
          confirmLabel={duplicateConfirm?.confirmLabel ?? "Cập nhật"}
          onConfirm={async () => question.answer(true)}
          onClose={() => {
            // No effect if already confirmed.
            question.answer(false)
            setQuestion(null)
          }}
        />
      ) : null}

      {deleting ? (
        <ConfirmDialog
          title={`Xóa ${noun}?`}
          description={`"${recordLabel(deleting)}" sẽ bị xóa khỏi danh sách. Thao tác được ghi vào nhật ký hệ thống.`}
          confirmLabel="Xóa"
          onConfirm={() => handleDelete(deleting)}
          onClose={() => setDeleting(null)}
        />
      ) : null}
    </>
  )
}

/** A sub-section has its own file; the full list keeps the combined one. */
function RecordExcelActions({
  section,
  ...props
}: React.ComponentProps<typeof ExcelActions> & { section?: string }) {
  return section ? (
    <SectionExcelActions key={section} section={section} {...props} />
  ) : (
    <ExcelActions {...props} />
  )
}
