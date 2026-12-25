/** Pure rules of "Xuất dữ liệu": the order of rows and of columns. */
import type { Row, Table } from "@tanstack/react-table"

/**
 * Every row, ignoring the filters, in the table's current sort order. TanStack
 * only sorts the filtered rows, so its rules are repeated here.
 */
export function sortAllRows<T>(table: Table<T>): Row<T>[] {
  const sorting = table.getState().sorting
  return [...table.getCoreRowModel().rows].sort((a, b) => {
    for (const { id, desc } of sorting) {
      const column = table.getColumn(id)
      if (!column?.getCanSort()) continue
      const sortUndefined = column.columnDef.sortUndefined ?? 1
      const aEmpty = a.getValue(id) === undefined
      const bEmpty = b.getValue(id) === undefined
      if (sortUndefined && (aEmpty || bEmpty)) {
        if (aEmpty && bEmpty) continue
        if (sortUndefined === "first") return aEmpty ? -1 : 1
        if (sortUndefined === "last") return aEmpty ? 1 : -1
        const result = aEmpty ? sortUndefined : -sortUndefined
        return desc ? -result : result
      }
      const result = column.getSortingFn()(a, b, id)
      if (result !== 0) return desc ? -result : result
    }
    return a.index - b.index
  })
}

/**
 * Fields in the order of the table's columns. A field without a column of its
 * own (e.g. "Đến ngày") stays right after the field listed before it.
 */
export function orderByColumns<F extends { key: string }>(
  fields: F[],
  columnIds: string[]
): F[] {
  let position = -1
  return fields
    .map((field) => {
      const index = columnIds.indexOf(field.key)
      if (index >= 0) position = index
      return { field, position }
    })
    .sort((a, b) => a.position - b.position)
    .map((item) => item.field)
}
