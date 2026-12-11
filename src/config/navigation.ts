import {
  Contact,
  FileText,
  House,
  LayoutDashboard,
  Settings,
  ShieldAlert,
  Store,
  Users,
  type LucideIcon,
} from "lucide-react"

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
 * /dashboard-2, /tasks, /chat, /calendar, /resend, /telegram,
 * the demo pages under /errors/*, and the template-only settings pages
 * /settings/account, /settings/notifications, /settings/connections.
 */
export const navGroups: NavGroup[] = [
  {
    label: "Tổng quan",
    items: [{ title: "Tổng quan", url: "/dashboard", icon: LayoutDashboard }],
  },
  {
    label: "Dữ liệu khu phố",
    items: [
      { title: "Đối tượng", url: "/doi-tuong", icon: ShieldAlert },
      { title: "Cơ sở kinh doanh", url: "/co-so-kinh-doanh", icon: Store },
      { title: "Dân cư", url: "/dan-cu", icon: House },
    ],
  },
  {
    label: "Ứng dụng",
    items: [
      { title: "Khách hàng (mẫu)", url: "/customers", icon: Contact },
      { title: "Tài liệu", url: "/documents", icon: FileText },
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
