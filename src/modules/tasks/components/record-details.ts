import type { DetailItem } from "@/components/records/record-detail-dialog"

import { categories, priorities, statuses } from "../services/task-mock-data"
import type { Task } from "../services/types/task-types"

const labelIn = (
  options: readonly { value: string; label: string }[],
  value: string
) => options.find((option) => option.value === value)?.label ?? value

export function taskDetails(task: Task): DetailItem[] {
  return [
    { label: "Mã công việc", value: task.id },
    { label: "Tiêu đề", value: task.title, wide: true },
    { label: "Danh mục", value: labelIn(categories, task.category) },
    { label: "Trạng thái", value: labelIn(statuses, task.status) },
    { label: "Mức ưu tiên", value: labelIn(priorities, task.priority) },
  ]
}
