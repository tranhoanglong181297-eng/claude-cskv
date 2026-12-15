import type { DetailItem } from "@/components/records/record-detail-dialog"

import {
  getProviderLabel,
  type Role,
  type User,
  type UserRole,
} from "../services/types/user-types"
import { genderOptions, statusOptions } from "./user-columns"

const labelIn = (
  options: readonly { value: string; label: string }[],
  value: string
) => options.find((option) => option.value === value)?.label ?? value

const dateTime = (value: string | null | undefined) =>
  value ? new Date(value).toLocaleString("vi-VN") : ""

const yesNo = (value: boolean) => (value ? "Có" : "Không")

export function userDetails(
  user: User,
  roles: Role[],
  userRoles: UserRole[]
): DetailItem[] {
  const assigned = roles.filter((role) =>
    userRoles.some((ur) => ur.uid === user.uid && ur.roleId === role.id)
  )
  return [
    { label: "Họ và tên", value: user.name },
    { label: "Email", value: user.email },
    { label: "Giới tính", value: labelIn(genderOptions, user.gender) },
    { label: "Số điện thoại", value: user.phone },
    { label: "Địa chỉ", value: user.address, wide: true },
    { label: "Trạng thái", value: labelIn(statusOptions, user.status) },
    { label: "Role", value: assigned.map((role) => role.name).join(", ") },
    {
      label: "Phương thức đăng nhập",
      value: user.providers.map(getProviderLabel).join(", "),
    },
    { label: "Đã xác minh email", value: yesNo(user.emailVerified) },
    { label: "Tài khoản bị khóa", value: yesNo(user.disabled) },
    { label: "Đăng nhập gần nhất", value: dateTime(user.lastSignInTime) },
    { label: "Ngày tạo tài khoản", value: dateTime(user.creationTime) },
    { label: "Ngày tạo hồ sơ", value: dateTime(user.profileCreatedAt) },
    { label: "Ngày cập nhật hồ sơ", value: dateTime(user.profileUpdatedAt) },
    { label: "Mã người dùng (UID)", value: user.uid, wide: true },
    { label: "Đường dẫn ảnh đại diện", value: user.photoURL, wide: true },
  ]
}

export function roleDetails(role: Role, userRoles: UserRole[]): DetailItem[] {
  const count = userRoles.filter((ur) => ur.roleId === role.id).length
  return [
    { label: "Tên role", value: role.name },
    { label: "ID", value: role.id },
    { label: "Mô tả", value: role.description, wide: true },
    { label: "Số người dùng", value: String(count) },
    { label: "Ngày tạo", value: dateTime(role.createdAt) },
    { label: "Ngày cập nhật", value: dateTime(role.updatedAt) },
  ]
}
