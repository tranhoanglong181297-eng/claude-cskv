"use client"

import type {
  FormField,
  FormValues,
} from "@/components/records/record-form-dialog"
import { RecordPage } from "@/components/records/record-page"
import { formatDate, formatDateTime, labelOf } from "@/lib/format"
import { GIOI_TINH } from "@/modules/doi-tuong/services/types/doi-tuong-types"

import { pandoraService } from "../services/pandora-services"
import {
  HANH_DONG,
  LIMITED_FIELDS,
  SUMMARY_FIELDS,
  TINH_TRANG,
  TRANG_THAI_DIEN_BIEN,
  VAI_TRO,
  isCaseProfile,
  isLimitedProfile,
  pandoraInputSchema,
  type Pandora,
} from "../services/types/pandora-types"
import { pandoraColumns } from "./columns"
import { DecisionActions } from "./decision-actions"
import { EntriesField, type EntryInput } from "./entries-field"
import { HinhAnhField } from "./hinh-anh-field"

/** The server sends a state for case profiles only; new ones are never that. */
const isCase = (values: FormValues) => Boolean(values.tinhTrang)

/** Mirrors what the server keeps and sends for this kind of profile. */
function isKept(name: string, values: FormValues): boolean {
  if (values.noiDungKhoa === "true") return SUMMARY_FIELDS.has(name)
  return (
    !isLimitedProfile({
      loaiHoSo: isCase(values) ? "vu_viec" : undefined,
      vaiTro: String(values.vaiTro),
    }) || LIMITED_FIELDS.has(name)
  )
}

const inTab = (tab: string, fields: FormField[]): FormField[] =>
  fields.map((field) => ({
    ...field,
    tab,
    visibleWhen: (values) => isKept(field.name, values),
    hideInView: true,
  }))

/** Shown for case profiles only. */
const caseOnly = (field: FormField): FormField => ({
  ...field,
  visibleWhen: isCase,
  hideInView: true,
})

/** Part of what was approved: fixed once a case profile is saved. */
const approved = (field: FormField): FormField => ({
  ...field,
  readOnlyWhen: (record) => Boolean(record.id) && isCaseProfile(record),
})

const text = (name: string, label: string, maxLength: number): FormField => ({
  name,
  label,
  type: "text",
  maxLength,
})

const longText = (name: string, label: string): FormField => ({
  name,
  label,
  type: "textarea",
  wide: true,
})

const list = (
  name: string,
  label: string,
  addLabel: string,
  inputs: readonly EntryInput[],
  newItem?: Record<string, string>
): FormField => ({
  name,
  label,
  type: "custom",
  render: (props) => (
    <EntriesField
      {...props}
      addLabel={addLabel}
      inputs={inputs}
      newItem={newItem}
    />
  ),
  wide: true,
})

/** Set by the server, so it only appears in the read-only details. */
const audit = (
  name: string,
  label: string,
  read: (record: Pandora) => string
): FormField => ({
  name,
  label,
  type: "computed",
  compute: (_values, record) => read(record as unknown as Pandora),
  viewOnly: true,
})

const personInputs: EntryInput[] = [
  { name: "hoTen", label: "Họ tên" },
  { name: "moiQuanHe", label: "Mối quan hệ" },
  { name: "ghiChu", label: "Ghi chú", type: "textarea" },
]

const fields: FormField[] = [
  caseOnly(
    approved({ ...text("soVuViec", "Số vụ việc", 100), required: true })
  ),
  caseOnly(
    approved({
      name: "vaiTro",
      label: "Vai trò trong vụ việc",
      type: "select",
      options: VAI_TRO,
      required: true,
      placeholder: "Chọn vai trò",
    })
  ),
  {
    ...audit("tinhTrang", "Tình trạng", (r) => labelOf(TINH_TRANG, r.tinhTrang)),
    visibleWhen: isCase,
    hideInView: true,
  },
  {
    ...audit("noiDungKhoa", "Nội dung hồ sơ", () => "Đang khóa"),
    visibleWhen: (values) => values.noiDungKhoa === "true",
    hideInView: true,
  },
  // What the approver decides on; read-only details of a case profile.
  caseOnly(
    audit("canCu", "Căn cứ pháp lý / Số hồ sơ", (r) => r.canCu ?? "")
  ),
  caseOnly(
    audit("ngayRaSoat", "Ngày rà soát", (r) => formatDate(r.ngayRaSoat))
  ),
  caseOnly(audit("mucDich", "Mục đích", (r) => r.mucDich ?? "")),
  caseOnly({
    ...list("lichSu", "Lịch sử phê duyệt", "", [
      {
        name: "hanhDong",
        label: "Quyết định",
        type: "select",
        options: HANH_DONG,
      },
      { name: "luc", label: "Ngày", type: "date" },
      { name: "nguoi", label: "Người quyết định" },
      { name: "lyDo", label: "Lý do" },
      { name: "ngayRaSoat", label: "Ngày rà soát", type: "date" },
    ]),
    viewOnly: true,
  }),

  ...inTab("Nhân thân", [
    approved({ ...text("hoTen", "Họ và tên", 100), required: true }),
    text("tenGoiKhac", "Tên gọi khác", 200),
    {
      ...text("ngaySinh", "Ngày, tháng, năm sinh", 10),
      placeholder: "yyyy, mm/yyyy hoặc dd/mm/yyyy",
    },
    {
      name: "gioiTinh",
      label: "Giới tính",
      type: "select",
      options: GIOI_TINH,
      clearable: true,
      placeholder: "Chọn giới tính",
    },
    { ...text("soCccd", "Số CCCD", 12), digitsOnly: true },
    text("soDienThoai", "Số điện thoại", 100),
    { ...text("diaChi", "Địa chỉ", 300), wide: true },
    text("ngheNghiep", "Nghề nghiệp", 200),
    text("hocVan", "Trình độ học vấn", 200),
    list("truongTuyChinh", "Thông tin bổ sung", "Thêm trường", [
      { name: "ten", label: "Tên trường" },
      { name: "giaTri", label: "Nội dung" },
    ]),
  ]),

  ...inTab("Quan hệ", [
    list("giaDinh", "Gia đình", "Thêm người thân", personInputs),
    list("banBe", "Bạn bè", "Thêm bạn bè", personInputs),
    list("nguoiLienQuan", "Người liên quan", "Thêm người", personInputs),
  ]),

  ...inTab("Sinh hoạt", [
    longText("soThich", "Sở thích"),
    longText("thoiQuen", "Thói quen"),
    longText("noiThuongLui", "Nơi thường lui tới"),
    longText("phuongTien", "Phương tiện"),
  ]),

  ...inTab("Đánh giá", [
    longText("diemManh", "Điểm mạnh"),
    longText("diemYeu", "Điểm yếu"),
    longText("ghiChu", "Ghi chú"),
  ]),

  ...inTab("Hình ảnh", [
    {
      name: "hinhAnh",
      label: "Hình ảnh",
      type: "custom",
      render: (props) => <HinhAnhField {...props} />,
      wide: true,
    },
  ]),

  ...inTab("Diễn biến", [
    list(
      "dienBien",
      "Diễn biến",
      "Thêm diễn biến",
      [
        { name: "ngay", label: "Ngày", type: "date" },
        {
          name: "trangThai",
          label: "Trạng thái",
          type: "select",
          options: TRANG_THAI_DIEN_BIEN,
        },
        { name: "noiDung", label: "Nội dung", type: "textarea" },
        { name: "nguon", label: "Nguồn" },
        { name: "nguoiNhap", label: "Người nhập", readOnly: true },
      ],
      { trangThai: "chua_xac_minh" }
    ),
  ]),

  audit("nguoiTao", "Người tạo", (r) => r.nguoiTao ?? ""),
  audit("createdAt", "Thời điểm tạo", (r) => formatDateTime(r.createdAt)),
  audit("nguoiCapNhat", "Người cập nhật", (r) => r.nguoiCapNhat ?? ""),
  audit("updatedAt", "Thời điểm cập nhật", (r) => formatDateTime(r.updatedAt)),
]

/** Only older case profiles have a state. */
const filters = (records: Pandora[]) =>
  records.some((r) => r.tinhTrang)
    ? [
        {
          columnId: "tinhTrang",
          allLabel: "Tất cả tình trạng",
          options: TINH_TRANG,
        },
      ]
    : []
const toRows = (records: Pandora[]) => records
const defaultValues = {}
const isEditable = (record: Pandora) =>
  !record.tinhTrang || record.tinhTrang === "dang_mo"

/** Tells approvers what is waiting for them. */
function summary(records: Pandora[]) {
  const waiting = (state: Pandora["tinhTrang"]) =>
    records.filter((r) => r.coTheDuyet && r.tinhTrang === state).length
  const pending = waiting("cho_duyet")
  const due = waiting("den_han")
  if (pending + due === 0) return null
  return (
    <p className="rounded-md border p-3 text-sm">
      Cần bạn quyết định: {pending} hồ sơ chờ duyệt, {due} hồ sơ đến hạn rà
      soát.
    </p>
  )
}
// The case columns are empty for every new profile.
const initialVisibility = {
  nguoiCapNhat: false,
  soVuViec: false,
  vaiTro: false,
}
const view = { columnId: "hoTen", title: "Hồ sơ Pandora" }

export function PandoraView() {
  return (
    <RecordPage
      title="Pandora"
      description="Hồ sơ chi tiết của đối tượng. Dữ liệu mật, không chia sẻ ra ngoài."
      noun="hồ sơ"
      service={pandoraService}
      schema={pandoraInputSchema}
      fields={fields}
      defaultValues={defaultValues}
      columns={pandoraColumns}
      toRows={toRows}
      filters={filters}
      summary={summary}
      isEditable={isEditable}
      search={{
        columnId: "hoTen",
        placeholder: "Tìm trong hồ sơ Pandora",
        // Names typed here are not saved with the account's settings.
        transient: true,
      }}
      initialVisibility={initialVisibility}
      persistKey="table-pandora"
      dialogClassName="sm:max-w-4xl"
      adminOnlyWrite
      view={view}
      viewInMenu
      viewActions={(record, { reload, close }) => (
        <DecisionActions
          record={record}
          onDone={async () => {
            await reload()
            close()
          }}
        />
      )}
      recordLabel={(record) => record.hoTen}
    />
  )
}
