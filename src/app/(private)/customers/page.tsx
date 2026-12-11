"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { useSession } from "next-auth/react"
import { toast } from "sonner"
import { ArrowUp, BarChart3, CheckCircle2, Clock, Users } from "lucide-react"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { getErrorMessage } from "@/lib/api/client"
import { hasAdminAccess } from "@/lib/auth/permissions"
import { getCustomerColumns } from "@/modules/customers/components/columns"
import { DataTable } from "@/modules/customers/components/data-table"
import {
  createCustomer,
  deleteCustomer,
  getCustomers,
  getCustomerStats,
  seedCustomers,
  toCustomerInput,
  updateCustomer,
} from "@/modules/customers/services/customer-services"
import type {
  Customer,
  CustomerInput,
} from "@/modules/customers/services/types/customer-types"

export default function CustomersPage() {
  const { data: session } = useSession()
  const isAdmin = hasAdminAccess(session?.user)
  const [customers, setCustomers] = useState<Customer[]>([])
  const [dataMode, setDataMode] = useState<"firestore" | "mock" | undefined>()
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [isSeedingCustomers, setIsSeedingCustomers] = useState(false)

  const refreshCustomers = useCallback(async () => {
    const result = await getCustomers()
    setCustomers(result.data)
    setDataMode(result.mode)
  }, [])

  useEffect(() => {
    refreshCustomers()
      .then(() => setLoadError(null))
      .catch((error) => setLoadError(getErrorMessage(error)))
      .finally(() => setLoading(false))
  }, [refreshCustomers])

  // Add: errors are re-thrown so the dialog can show field errors.
  const handleAddCustomer = useCallback(async (input: CustomerInput) => {
    const created = await createCustomer(input)
    setCustomers((prev) => [created, ...prev])
    toast.success("Đã thêm khách hàng")
  }, [])

  // Edit: errors are re-thrown so the dialog stays open with the message.
  const handleUpdateCustomer = useCallback(async (customer: Customer) => {
    const updated = await updateCustomer(customer.id, toCustomerInput(customer))
    setCustomers((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    )
    toast.success("Đã cập nhật khách hàng")
  }, [])

  const handleDeleteCustomer = useCallback(async (customerId: string) => {
    try {
      await deleteCustomer(customerId)
      setCustomers((prev) => prev.filter((c) => c.id !== customerId))
      toast.success("Đã xóa khách hàng")
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }, [])

  const handleDuplicateCustomer = useCallback(async (customer: Customer) => {
    try {
      const created = await createCustomer({
        ...toCustomerInput(customer),
        fullName: `${customer.fullName} (Bản sao)`,
      })
      setCustomers((prev) => [created, ...prev])
      toast.success("Đã nhân bản khách hàng")
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }, [])

  const handleSeedCustomers = useCallback(async () => {
    try {
      setIsSeedingCustomers(true)
      const result = await seedCustomers()
      setCustomers(result.data)
      setDataMode(result.mode)
      toast.success(result.message)
    } catch (error) {
      toast.error(getErrorMessage(error))
    } finally {
      setIsSeedingCustomers(false)
    }
  }, [])

  const customerColumns = useMemo(
    () =>
      getCustomerColumns({
        onUpdateCustomer: handleUpdateCustomer,
        onDeleteCustomer: handleDeleteCustomer,
        onDuplicateCustomer: handleDuplicateCustomer,
      }),
    [handleDeleteCustomer, handleDuplicateCustomer, handleUpdateCustomer]
  )

  const stats = getCustomerStats(customers)
  const getPercent = (value: number) =>
    stats.total > 0 ? Math.round((value / stats.total) * 100) : 0

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-muted-foreground">Đang tải danh sách khách hàng...</div>
      </div>
    )
  }

  return (
    <>
      {/* Page Header */}
      <div className="flex flex-col gap-2 px-4 md:px-6">
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight">Khách hàng</h1>
          {dataMode === "mock" ? (
            <Badge variant="outline">Đang dùng dữ liệu mẫu</Badge>
          ) : null}
        </div>
        <p className="text-muted-foreground">
          Module mẫu minh họa cách thêm, sửa, xóa dữ liệu qua API. Các module
          khu phố sẽ làm theo cùng cách này.
        </p>
        {dataMode === "mock" ? (
          <p className="text-xs text-muted-foreground">
            Chưa cấu hình Firebase Admin: dữ liệu được giữ trong bộ nhớ máy chủ
            và sẽ trở về dữ liệu mẫu khi khởi động lại máy chủ.
          </p>
        ) : null}
        {loadError ? (
          <p className="text-sm text-destructive">{loadError}</p>
        ) : null}
      </div>

      {/* Mobile view placeholder */}
      <div className="md:hidden px-4 md:px-6">
        <div className="flex items-center justify-center h-96 border rounded-lg bg-muted/20">
          <div className="text-center p-8">
            <h3 className="text-lg font-semibold mb-2">Khách hàng</h3>
            <p className="text-muted-foreground">
              Vui lòng dùng màn hình lớn hơn để xem đầy đủ danh sách khách hàng.
            </p>
          </div>
        </div>
      </div>

      {/* Desktop view */}
      <div className="hidden h-full flex-1 flex-col space-y-6 px-4 md:px-6 md:flex">
        {/* Stats Cards */}
        <div className="grid gap-4 grid-cols-2 md:grid-cols-4">
          <Card>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-muted-foreground text-sm font-medium">
                    Tổng khách hàng
                  </p>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="text-2xl font-bold">{stats.total}</span>
                    <span className="flex items-center gap-0.5 text-sm text-green-500">
                      <ArrowUp className="size-3.5" />
                      {getPercent(stats.converted)}%
                    </span>
                  </div>
                </div>
                <div className="bg-secondary rounded-lg p-3">
                  <Users className="size-6" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-muted-foreground text-sm font-medium">
                    Mới
                  </p>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="text-2xl font-bold">{stats.new}</span>
                    <span className="flex items-center gap-0.5 text-sm text-green-500">
                      <ArrowUp className="size-3.5" />
                      {getPercent(stats.new)}%
                    </span>
                  </div>
                </div>
                <div className="bg-secondary rounded-lg p-3">
                  <BarChart3 className="size-6" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-muted-foreground text-sm font-medium">
                    Đang xử lý
                  </p>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="text-2xl font-bold">
                      {stats.inProgress}
                    </span>
                    <span className="flex items-center gap-0.5 text-sm text-green-500">
                      <ArrowUp className="size-3.5" />
                      {getPercent(stats.inProgress)}%
                    </span>
                  </div>
                </div>
                <div className="bg-secondary rounded-lg p-3">
                  <Clock className="size-6" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-muted-foreground text-sm font-medium">
                    Đã chốt
                  </p>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="text-2xl font-bold">
                      {stats.converted}
                    </span>
                    <span className="flex items-center gap-0.5 text-sm text-green-500">
                      <ArrowUp className="size-3.5" />
                      {getPercent(stats.converted)}%
                    </span>
                  </div>
                </div>
                <div className="bg-secondary rounded-lg p-3">
                  <CheckCircle2 className="size-6" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Data Table */}
        <Card>
          <CardHeader>
            <CardTitle>Danh sách khách hàng</CardTitle>
            <CardDescription>
              Xem, lọc và quản lý khách hàng.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DataTable
              data={customers}
              columns={customerColumns}
              onAddCustomer={handleAddCustomer}
              onSeedCustomers={isAdmin ? handleSeedCustomers : undefined}
              isSeedingCustomers={isSeedingCustomers}
            />
          </CardContent>
        </Card>
      </div>
    </>
  )
}
