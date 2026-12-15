"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { useSession } from "next-auth/react"
import type {
  ColumnDef,
  ColumnFiltersState,
  SortingState,
  VisibilityState,
} from "@tanstack/react-table"
import { flexRender } from "@tanstack/react-table"
import { Database, MoreHorizontal, Plus } from "lucide-react"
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
import { hasAdminAccess } from "@/lib/auth/permissions"

import { ConfirmDialog } from "./confirm-dialog"
import { ExcelActions } from "./excel-actions"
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
  /** API base of the list; enables Excel import / export for admins. */
  excelUrl: string
  schema: z.ZodType<TInput>
  fields: FormField[]
  defaultValues: Record<string, unknown>
  columns: ColumnDef<TRow>[]
  /** Derive table rows (extra computed properties) from the records. */
  toRows: (records: T[]) => TRow[]
  filters: (rows: TRow[]) => SelectFilter[]
  search?: SearchFilter
  initialFilters?: ColumnFiltersState
  initialVisibility?: VisibilityState
  initialSorting?: SortingState
  /** Only admins may add / edit. Delete and Excel are always admin only.
   * The API enforces this too. */
  adminOnlyWrite?: boolean
  recordLabel: (record: T) => string
  /** Make one column open the record read-only in the form dialog. */
  view?: { columnId: string; title: string }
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
  schema,
  fields,
  defaultValues,
  columns,
  toRows,
  filters,
  search,
  initialFilters,
  initialVisibility,
  initialSorting,
  adminOnlyWrite,
  recordLabel,
  view,
}: RecordPageProps<T, TInput, TRow>) {
  const { data: session } = useSession()
  const isAdmin = hasAdminAccess(session?.user)
  const canWrite = !adminOnlyWrite || isAdmin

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
  const [confirmSeed, setConfirmSeed] = useState(false)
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

  useEffect(() => {
    load()
      .then(() => setLoadError(null))
      .catch((error) => setLoadError(getErrorMessage(error)))
      .finally(() => setLoading(false))
  }, [load])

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
      if (!yes) throw new Error("Chưa lưu. Số liệu hiện có được giữ nguyên.")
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

  async function handleSeed() {
    try {
      const result = await service.seed()
      setRecords(result.data)
      setMode(result.mode)
      resetPage()
      toast.success(result.message)
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  const rows = useMemo(() => toRows(records), [records, toRows])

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
              <DropdownMenuItem onClick={() => setDialog({ record: row.original })}>
                Sửa
              </DropdownMenuItem>
              {isAdmin ? (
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
  }, [canWrite, isAdmin, columns, view])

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

      <div className="px-4 lg:px-6">
        <Card>
          <CardContent>
            {loading ? (
              <p className="py-10 text-center text-muted-foreground">
                Đang tải dữ liệu...
              </p>
            ) : (
              <DataTable
                data={rows}
                columns={tableColumns}
                pageResetKey={pageResetKey}
                initialFilters={initialFilters}
                initialVisibility={initialVisibility}
                initialSorting={initialSorting}
                toolbar={(table) => (
                  <DataTableToolbar
                    table={table}
                    filters={filters(rows)}
                    search={search}
                    actions={
                      <>
                        {isAdmin ? (
                          <Button
                            variant="outline"
                            size="sm"
                            className="cursor-pointer"
                            onClick={() => setConfirmSeed(true)}
                          >
                            <Database className="h-4 w-4" />
                            <span className="hidden lg:block">
                              Nạp dữ liệu mẫu
                            </span>
                          </Button>
                        ) : null}
                        {isAdmin ? (
                          <ExcelActions
                            apiUrl={excelUrl}
                            getIds={() =>
                              table
                                .getPrePaginationRowModel()
                                .rows.map((row) => row.original.id)
                            }
                            onImported={handleImported}
                          />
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
          fields={fields}
          schema={schema}
          initialValues={
            dialog.record === "new"
              ? defaultValues
              : (dialog.record as unknown as Record<string, unknown>)
          }
          onSubmit={handleSubmit}
          onClose={() => setDialog(null)}
        />
      ) : null}

      {question ? (
        <ConfirmDialog
          title="Cập nhật số liệu đã có?"
          description={question.message}
          confirmLabel="Cập nhật"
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

      {confirmSeed ? (
        <ConfirmDialog
          title="Nạp dữ liệu mẫu?"
          description="Các bản ghi mẫu sẽ được ghi đè về giá trị ban đầu. Ở chế độ dữ liệu mẫu, mọi thay đổi của danh sách này sẽ mất."
          confirmLabel="Nạp dữ liệu"
          onConfirm={handleSeed}
          onClose={() => setConfirmSeed(false)}
        />
      ) : null}
    </>
  )
}
