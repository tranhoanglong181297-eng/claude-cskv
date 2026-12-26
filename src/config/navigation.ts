import {
  FolderLock,
  House,
  IdCard,
  UsersRound,
  LayoutDashboard,
  Settings,
  ShieldAlert,
  Globe,
  Store,
  UserSearch,
  Users,
  type LucideIcon,
} from "lucide-react"

import { LOAI_HINH_CO_SO } from "@/modules/co-so-kinh-doanh/services/types/co-so-types"
import { LOAI_DOI_TUONG } from "@/modules/doi-tuong/services/types/doi-tuong-types"

import { CA_NHAN_MUC } from "@/modules/ca-nhan/config"

export type NavItem = {
  title: string
  url: string
  icon?: LucideIcon
  items?: { title: string; url: string }[]
}

export type NavGroup = {
  label: string
  /** Only visible to admins (see hasAdminAccess). */
  adminOnly?: boolean
  items: NavItem[]
}

/**
 * Single source of truth for the sidebar and the ⌘K command search.
 *
 * Hidden template modules (still in the codebase, not in the menu):
 * /tasks, /chat, /calendar, /resend, /telegram,
 * the demo pages under /errors/*, and the template-only settings pages
 * /settings/account, /settings/notifications, /settings/connections.
 */
export const navGroups: NavGroup[] = [
  {
    label: "Tổng quan",
    items: [{ title: "Tổng quan", url: "/dashboard", icon: LayoutDashboard }],
  },
  {
    label: "Dữ liệu địa bàn",
    items: [
      {
        title: "Người, tụ điểm nghi vấn",
        url: "/nghi-van",
        icon: UserSearch,
      },
      {
        title: "Đối tượng",
        url: "/doi-tuong",
        icon: ShieldAlert,
        items: [
          { title: "Tất cả đối tượng", url: "/doi-tuong" },
          ...LOAI_DOI_TUONG.map((loai) => ({
            title: loai.label,
            url: `/doi-tuong?loai=${loai.value}`,
          })),
        ],
      },
      {
        title: "Cơ sở kinh doanh",
        url: "/co-so-kinh-doanh",
        icon: Store,
        items: [
          { title: "Tất cả cơ sở", url: "/co-so-kinh-doanh" },
          ...LOAI_HINH_CO_SO.map((loai) => ({
            title: loai.label,
            url: `/co-so-kinh-doanh?loaiHinh=${loai.value}`,
          })),
        ],
      },
      {
        title: "Địa điểm người nước ngoài",
        url: "/dia-diem-nguoi-nuoc-ngoai",
        icon: Globe,
      },
      { title: "Dân cư", url: "/dan-cu", icon: House },
      { title: "BĐH Khu phố", url: "/ban-dieu-hanh", icon: UsersRound },
      {
        title: "Personal",
        url: "/ca-nhan",
        icon: IdCard,
        items: CA_NHAN_MUC.map((muc) => ({
          title: muc.title,
          url: `/ca-nhan/${muc.slug}`,
        })),
      },
      { title: "Pandora", url: "/pandora", icon: FolderLock },
    ],
  },
  {
    label: "Quản trị",
    adminOnly: true,
    items: [
      { title: "Người dùng & Phân quyền", url: "/admin/users", icon: Users },
    ],
  },
  {
    label: "Hệ thống",
    items: [
      {
        title: "Cài đặt",
        url: "#",
        icon: Settings,
        items: [
          { title: "Hồ sơ cá nhân", url: "/settings/user" },
          { title: "Giao diện", url: "/settings/appearance" },
        ],
      },
    ],
  },
]

export function getVisibleNavGroups(isAdmin: boolean): NavGroup[] {
  return navGroups.filter((group) => !group.adminOnly || isAdmin)
}
