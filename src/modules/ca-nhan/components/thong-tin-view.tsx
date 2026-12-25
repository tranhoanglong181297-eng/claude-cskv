"use client"

import { useEffect, useMemo, useState } from "react"
import { getCoreRowModel, useReactTable } from "@tanstack/react-table"
import { KeyRound, Pencil } from "lucide-react"
import { toast } from "sonner"

import { ExportButton } from "@/components/records/export-dialog"
import { ImageView } from "@/components/records/image-field"
import {
  RecordFormDialog,
  type FormField,
} from "@/components/records/record-form-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  getErrorMessage,
  MODULE_LOCKED_EVENT,
  type ApiResult,
} from "@/lib/api/client"
import { formatDate, labelOf } from "@/lib/format"
import { HINH_ANH_MAX_BYTES } from "@/lib/image-input"
import { updatedAtLabel } from "@/lib/updated-at"
import { cn } from "@/lib/utils"

import { CA_NHAN_API } from "../config"
import { thongTinService } from "../services/ca-nhan-services"
import {
  GIOI_TINH,
  thongTinInputSchema,
  type ThongTin,
  type ThongTinInput,
} from "../services/types/thong-tin-types"
import { CaNhanCodeCard } from "./access"

const URL = `${CA_NHAN_API}/thong-tin`
const portraitUrl = (imageId: unknown) => `${URL}/anh?v=${imageId}`

const text = (
  name: keyof ThongTinInput,
  label: string,
  maxLength: number,
  extra: Partial<FormField> = {}
): FormField => ({ name, label, type: "text", maxLength, ...extra })
const date = (name: keyof ThongTinInput, label: string): FormField => ({
  name,
  label,
  type: "datetext",
})

const fields: FormField[] = [
  {
    name: "anhChanDung",
    label: "Ảnh chân dung",
    type: "image",
    header: true,
    pasteable: true,
    maxBytes: HINH_ANH_MAX_BYTES,
    sizeError: "Dung lượng ảnh tối đa là 2 MB",
    imageSrc: (record) => portraitUrl(record.anhChanDung),
  },
  text("hoTen", "Họ và tên", 100, { required: true, header: true }),
  text("tenGoiKhac", "Tên gọi khác", 100, { header: true }),
  { ...date("ngaySinh", "Ngày sinh"), section: "Thông tin cơ bản" },
  {
    name: "gioiTinh",
    label: "Giới tính",
    type: "select",
    options: GIOI_TINH,
    clearable: true,
  },
  text("soCccd", "Số CCCD", 12, { digitsOnly: true, placeholder: "12 chữ số" }),
  date("ngayCap", "Ngày cấp"),
  text("noiCap", "Nơi cấp", 200, { wide: true }),
  text("danToc", "Dân tộc", 50),
  text("tonGiao", "Tôn giáo", 50),
  text("queQuan", "Quê quán", 300, { wide: true, section: "Nơi ở, liên hệ" }),
  text("noiThuongTru", "Nơi thường trú", 300, { wide: true }),
  text("noiOHienNay", "Nơi ở hiện nay", 300, { wide: true }),
  text("soDienThoai", "Số điện thoại", 20, { placeholder: "10 chữ số" }),
  text("email", "Email", 200),
  text("donVi", "Đơn vị", 200, { section: "Công tác", wide: true }),
  text("chucVu", "Chức vụ", 200),
  text("capBac", "Cấp bậc", 100),
  text("soHieu", "Số hiệu", 50),
  date("ngayVaoNganh", "Ngày vào ngành"),
  { ...date("ngayVaoDoan", "Ngày vào Đoàn"), section: "Đoàn, Đảng, trình độ" },
  date("ngayVaoDang", "Ngày vào Đảng"),
  date("ngayChinhThuc", "Ngày chính thức"),
  text("trinhDoHocVan", "Trình độ học vấn", 200),
  text("trinhDoLyLuan", "Trình độ lý luận chính trị", 200, { wide: true }),
  { name: "ghiChu", label: "Ghi chú", type: "textarea", wide: true },
]

function display(field: FormField, profile: ThongTin): string {
  const value = profile[field.name as keyof ThongTin]
  if (!value) return "—"
  if (field.type === "datetext") return formatDate(String(value))
  if (field.type === "select") return labelOf(field.options!, String(value))
  return String(value)
}

export function ThongTinView() {
  const [profile, setProfile] = useState<ThongTin | null>(null)
  const [mode, setMode] = useState<ApiResult<unknown>["mode"]>()
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState("")
  const [editing, setEditing] = useState(false)
  const [changingCode, setChangingCode] = useState(false)

  useEffect(() => {
    thongTinService
      .get()
      .then((result) => {
        setProfile(result.data)
        setMode(result.mode)
      })
      .catch((error) => setLoadError(getErrorMessage(error)))
      .finally(() => setLoading(false))
  }, [])

  async function save(input: ThongTinInput) {
    const result = await thongTinService.save(input)
    setProfile(result.data)
    toast.success(result.message)
  }

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3 px-4 lg:px-6">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">
              Thông tin cá nhân
            </h1>
            {mode === "mock" ? (
              <Badge variant="outline">Đang dùng dữ liệu mẫu</Badge>
            ) : null}
          </div>
          <p className="text-muted-foreground">
            Hồ sơ của bạn. Chỉ bạn xem được dữ liệu này.
          </p>
          {loadError ? (
            <p className="text-sm text-destructive">{loadError}</p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="cursor-pointer"
            onClick={() => setChangingCode(true)}
          >
            <KeyRound className="h-4 w-4" />
            Đổi mã truy cập
          </Button>
          {profile ? <ProfileExport profile={profile} /> : null}
          {loading || loadError ? null : (
            <Button
              size="sm"
              className="cursor-pointer"
              onClick={() => setEditing(true)}
            >
              <Pencil className="h-4 w-4" />
              {profile ? "Sửa thông tin" : "Nhập thông tin"}
            </Button>
          )}
        </div>
      </div>

      <div className="px-4 lg:px-6">
        <Card>
          <CardContent>
            {loading ? (
              <p className="py-10 text-center text-muted-foreground">
                Đang tải dữ liệu...
              </p>
            ) : profile ? (
              <div className="flex flex-col gap-6 md:flex-row">
                <div className="shrink-0 self-center md:self-start">
                  <ImageView
                    id="anh-chan-dung"
                    src={
                      profile.anhChanDung
                        ? portraitUrl(profile.anhChanDung)
                        : undefined
                    }
                    alt="Ảnh chân dung"
                  />
                </div>
                <dl className="grid min-w-0 flex-1 grid-cols-1 gap-4 sm:grid-cols-2">
                  {fields
                    .filter((field) => field.type !== "image")
                    .map((field) => (
                      <div
                        key={field.name}
                        className={cn("min-w-0", field.wide && "sm:col-span-2")}
                      >
                        <dt className="text-sm text-muted-foreground">
                          {field.label}
                        </dt>
                        <dd className="text-sm font-medium break-words whitespace-pre-line">
                          {display(field, profile)}
                        </dd>
                      </div>
                    ))}
                  <div>
                    <dt className="text-sm text-muted-foreground">
                      Ngày cập nhật
                    </dt>
                    <dd className="text-sm font-medium">
                      {updatedAtLabel(profile)}
                    </dd>
                  </div>
                </dl>
              </div>
            ) : (
              <p className="py-10 text-center text-muted-foreground">
                {loadError
                  ? "Không có dữ liệu."
                  : "Bạn chưa nhập thông tin cá nhân."}
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {editing ? (
        <RecordFormDialog
          title="Thông tin cá nhân"
          fields={fields}
          schema={thongTinInputSchema}
          initialValues={
            (profile ?? {}) as unknown as Record<string, unknown>
          }
          onSubmit={save}
          onClose={() => setEditing(false)}
        />
      ) : null}

      {changingCode ? (
        <Dialog open onOpenChange={setChangingCode}>
          <DialogContent className="p-0">
            <DialogTitle className="sr-only">Đổi mã truy cập</DialogTitle>
            <DialogDescription className="sr-only">
              Mã mở mục Cá nhân của bạn.
            </DialogDescription>
            <CaNhanCodeCard
              // The new code ended this unlock: ask for it.
              onSaved={() =>
                window.dispatchEvent(new Event(MODULE_LOCKED_EVENT))
              }
            />
          </DialogContent>
        </Dialog>
      ) : null}
    </>
  )
}

/** The shared export dialog works on a table: here, one with a single row. */
function ProfileExport({ profile }: { profile: ThongTin }) {
  const data = useMemo(() => [profile], [profile])
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data,
    columns: [],
    getRowId: (row) => row.id,
    getCoreRowModel: getCoreRowModel(),
  })
  return <ExportButton table={table} apiUrl={URL} />
}
