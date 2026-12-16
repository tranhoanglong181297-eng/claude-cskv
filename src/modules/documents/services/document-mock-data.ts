import { FileEdit, FileText } from "lucide-react"

export const documentStatuses = [
  {
    value: "draft",
    label: "Draft",
    icon: FileEdit,
  },
  {
    value: "published",
    label: "Published",
    icon: FileText,
  },
] as const
