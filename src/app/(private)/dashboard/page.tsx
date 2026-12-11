import { ChartAreaInteractive } from "@/modules/dashboard-1/components/chart-area-interactive"
import { SectionCards } from "@/modules/dashboard-1/components/section-cards"
import { siteConfig } from "@/config/site"

export const metadata = { title: "Tổng quan" }

// NOTE: the cards and chart below still show template sample data.
// They will be replaced by neighborhood statistics in phase 4.
export default function Page() {
  return (
    <>
      <div className="px-4 lg:px-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-bold tracking-tight">Tổng quan</h1>
          <p className="text-muted-foreground">
            Chào mừng đến với hệ thống {siteConfig.name}. Số liệu dưới đây là dữ liệu mẫu.
          </p>
        </div>
      </div>

      <div className="@container/main px-4 lg:px-6 space-y-6">
        <SectionCards />
        <ChartAreaInteractive />
      </div>
    </>
  )
}
