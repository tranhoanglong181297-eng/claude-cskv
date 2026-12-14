import { Badge } from "@/components/ui/badge"
import type { FilterOption } from "@/components/data-table/toolbar"
import { cn } from "@/lib/utils"

/** An option's text, shown as a colored badge when the option has a color. */
export function OptionLabel({ option }: { option: FilterOption }) {
  if (!option.className) return option.label
  return (
    <Badge variant="outline" className={cn(option.className)}>
      {option.label}
    </Badge>
  )
}
