import type { ColumnDef } from "@tanstack/react-table"

/**
 * Running number following the current filters and sorting, continuing across
 * pages. Display only: without an accessor it is neither sortable nor listed
 * in "Hiển thị".
 */
export function sttColumn<T>(): ColumnDef<T> {
  return {
    id: "stt",
    header: "STT",
    cell: ({ row, table }) => (
      <span className="text-muted-foreground tabular-nums">
        {table
          .getPrePaginationRowModel()
          .rows.findIndex((other) => other.id === row.id) + 1}
      </span>
    ),
    enableSorting: false,
    enableHiding: false,
  }
}
