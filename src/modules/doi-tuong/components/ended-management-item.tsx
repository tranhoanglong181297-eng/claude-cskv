import { formatDate, labelOf } from "@/lib/format"

import {
  DIEN_QUAN_LY,
  DIEN_QUAN_LY_KET_THUC,
  DIEN_QUAN_LY_KET_THUC_LABEL,
  THI_HANH_AN_KET_THUC,
  THI_HANH_AN_KET_THUC_LABEL,
} from "../services/types/doi-tuong-types"

type Item = Record<string, unknown>

const text = (value: unknown) => (typeof value === "string" ? value : "")

function formatDateTime(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  return date.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })
}

/**
 * Read-only block for a "Diện quản lý đã kết thúc" entry of "Tiền án, tiền
 * sự". Returns null for any other entry, so it works as `readOnlyItem`.
 */
export function renderEndedManagement(item: Item) {
  if (
    item.loaiMuc !== DIEN_QUAN_LY_KET_THUC &&
    item.loaiMuc !== THI_HANH_AN_KET_THUC
  ) {
    return null
  }
  const sentence = item.loaiMuc === THI_HANH_AN_KET_THUC

  const tuNgay = text(item.tuNgay)
  const denNgay = text(item.denNgay)
  const period =
    tuNgay && denNgay
      ? `${formatDate(tuNgay)} - ${formatDate(denNgay)}`
      : tuNgay
        ? `từ ${formatDate(tuNgay)}`
        : denNgay
          ? `đến ${formatDate(denNgay)}`
          : ""
  const rows: [string, string][] = [
    ...(sentence
      ? ([
          ["Tội danh", text(item.toiDanh)],
          ["Hình phạt", text(item.hinhPhat)],
          ["TAND xử", text(item.tand)],
          ["Số bản án/quyết định", text(item.soBanAn)],
          ["Thời gian chấp hành", period],
        ] as [string, string][])
      : ([
          ["Diện quản lý", labelOf(DIEN_QUAN_LY, text(item.dienQuanLy))],
          ["Thời hạn", period],
          ["Số quyết định", text(item.soQuyetDinh)],
        ] as [string, string][])),
    [
      "Xác nhận bởi",
      [text(item.xacNhanBoi), formatDateTime(text(item.xacNhanLuc))]
        .filter(Boolean)
        .join(" lúc "),
    ],
  ]

  return (
    <div className="space-y-1 rounded-md border border-dashed bg-muted/40 p-3 text-sm">
      <p className="font-medium">{sentence ? THI_HANH_AN_KET_THUC_LABEL : DIEN_QUAN_LY_KET_THUC_LABEL}</p>
      {rows
        .filter(([, value]) => value)
        .map(([label, value]) => (
          <p key={label} className="break-words">
            <span className="text-muted-foreground">{label}: </span>
            {value}
          </p>
        ))}
    </div>
  )
}
