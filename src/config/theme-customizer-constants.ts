import type { 
  SidebarVariant, 
  SidebarCollapsibleOption, 
  SidebarSideOption, 
  RadiusOption, 
  BrandColor 
} from '@/types/theme-customizer'

// Radius options
export const radiusOptions: RadiusOption[] = [
  { name: "0", value: "0rem" },
  { name: "0.3", value: "0.3rem" },
  { name: "0.5", value: "0.5rem" },
  { name: "0.75", value: "0.75rem" },
  { name: "1.0", value: "1rem" },
]

// Sidebar variant options
export const sidebarVariants: SidebarVariant[] = [
  { name: "Mặc định", value: "sidebar", description: "Thanh bên tiêu chuẩn" },
  { name: "Nổi", value: "floating", description: "Thanh bên nổi có viền" },
  { name: "Lồng", value: "inset", description: "Thanh bên lồng, bo góc" },
]

// Sidebar collapsible options
export const sidebarCollapsibleOptions: SidebarCollapsibleOption[] = [
  { name: "Ẩn hẳn", value: "offcanvas", description: "Trượt ra khỏi màn hình" },
  { name: "Biểu tượng", value: "icon", description: "Chỉ hiện biểu tượng" },
  { name: "Không thu", value: "none", description: "Luôn hiển thị" },
]

// Sidebar side options
export const sidebarSideOptions: SidebarSideOption[] = [
  { name: "Trái", value: "left" },
  { name: "Phải", value: "right" },
]

// Define brand colors for custom color inputs
export const baseColors: BrandColor[] = [
  { name: "Màu chính", cssVar: "--primary" },
  { name: "Chữ trên màu chính", cssVar: "--primary-foreground" },
  { name: "Màu phụ", cssVar: "--secondary" },
  { name: "Chữ trên màu phụ", cssVar: "--secondary-foreground" },
  { name: "Màu nhấn", cssVar: "--accent" },
  { name: "Chữ trên màu nhấn", cssVar: "--accent-foreground" },
  { name: "Màu nền nhạt", cssVar: "--muted" },
  { name: "Chữ nhạt", cssVar: "--muted-foreground" },
]
