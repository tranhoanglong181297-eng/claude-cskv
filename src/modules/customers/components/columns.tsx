"use client"

import type { ColumnDef } from "@tanstack/react-table"

import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { cn } from "@/lib/utils"

import {
  priorities,
  services,
  statuses,
} from "@/modules/customers/services/customer-mock-data"
import type { Customer } from "@/modules/customers/services/types/customer-types"
import { DataTableColumnHeader } from "./data-table-column-header"
import { DataTableRowActions } from "./data-table-row-actions"

interface CustomerColumnActions {
  onUpdateCustomer?: (customer: Customer) => void | Promise<void>
  onDeleteCustomer?: (customerId: string) => void | Promise<void>
  onDuplicateCustomer?: (customer: Customer) => void | Promise<void>
}

export function getCustomerColumns({
  onUpdateCustomer,
  onDeleteCustomer,
  onDuplicateCustomer,
}: CustomerColumnActions = {}): ColumnDef<Customer>[] {
  return [
    {
      id: "select",
      header: ({ table }) => (
        <Checkbox
          checked={
            table.getIsAllPageRowsSelected() ||
            (table.getIsSomePageRowsSelected() && "indeterminate")
          }
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
          aria-label="Chọn tất cả"
          className="translate-y-[2px] cursor-pointer"
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
          aria-label="Chọn dòng"
          className="translate-y-[2px] cursor-pointer"
        />
      ),
      enableSorting: false,
      enableHiding: false,
    },
    {
      accessorKey: "id",
      meta: { label: "Mã" },
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Mã" />
      ),
      cell: ({ row }) => (
        <div
          className="w-[90px] truncate font-medium"
          title={row.getValue("id")}
        >
          {row.getValue("id")}
        </div>
      ),
      enableHiding: false,
    },
    {
      accessorKey: "fullName",
      meta: { label: "Họ và tên" },
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Họ và tên" />
      ),
      cell: ({ row }) => (
        <div className="flex space-x-2">
          <span className="max-w-[200px] truncate font-medium">
            {row.getValue("fullName")}
          </span>
        </div>
      ),
    },
    {
      accessorKey: "email",
      meta: { label: "Email" },
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Email" />
      ),
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">
          {row.getValue("email")}
        </span>
      ),
    },
    {
      accessorKey: "phoneNumber",
      meta: { label: "Số điện thoại" },
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Số điện thoại" />
      ),
      cell: ({ row }) => (
        <span className="text-sm">{row.getValue("phoneNumber")}</span>
      ),
    },
    {
      accessorKey: "serviceName",
      meta: { label: "Dịch vụ" },
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Dịch vụ" />
      ),
      cell: ({ row }) => {
        const service = services.find(
          (s) => s.value === row.getValue("serviceName")
        )

        if (!service) {
          return null
        }

        return (
          <div className="flex w-[140px] items-center">
            <Badge variant="outline">{service.label}</Badge>
          </div>
        )
      },
      filterFn: (row, id, value) => {
        return value.includes(row.getValue(id))
      },
    },
    {
      accessorKey: "status",
      meta: { label: "Trạng thái" },
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Trạng thái" />
      ),
      cell: ({ row }) => {
        const status = statuses.find((s) => s.value === row.getValue("status"))

        if (!status) {
          return null
        }

        return (
          <div className="flex w-[130px] items-center">
            {status.icon && (
              <status.icon className="mr-2 h-4 w-4 text-muted-foreground" />
            )}
            <span className="text-sm">{status.label}</span>
          </div>
        )
      },
      filterFn: (row, id, value) => {
        return value.includes(row.getValue(id))
      },
    },
    {
      accessorKey: "priority",
      meta: { label: "Mức ưu tiên" },
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Mức ưu tiên" />
      ),
      cell: ({ row }) => {
        const priority = priorities.find(
          (p) => p.value === row.getValue("priority")
        )

        if (!priority) {
          return null
        }

        const priorityColors = {
          vip: "border-purple-600 text-purple-700 dark:text-purple-400",
          high: "border-red-700 text-red-700 dark:text-red-400",
          medium: "border-blue-500 text-blue-700 dark:text-blue-400",
          low: "border-gray-500 text-gray-700 dark:text-gray-400",
        }

        return (
          <div className="flex items-center">
            <Badge
              variant="outline"
              className={cn(
                "pl-2",
                priorityColors[priority.value as keyof typeof priorityColors]
              )}
            >
              <span className="text-sm">{priority.label}</span>
            </Badge>
          </div>
        )
      },
      filterFn: (row, id, value) => {
        return value.includes(row.getValue(id))
      },
    },
    {
      id: "actions",
      cell: ({ row }) => (
        <DataTableRowActions
          row={row}
          onUpdateCustomer={onUpdateCustomer}
          onDeleteCustomer={onDeleteCustomer}
          onDuplicateCustomer={onDuplicateCustomer}
        />
      ),
    },
  ]
}

export const columns = getCustomerColumns()
