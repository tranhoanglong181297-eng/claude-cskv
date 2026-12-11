// Categorical slots of the validated dataviz reference palette, in fixed order
// (light / dark steps). Color follows the category, never its rank, and does
// not change with the app's theme presets.
export const CATEGORY_COLORS = [
  { light: "#257de0", dark: "#338ced" },
  { light: "#f47230", dark: "#e76624" },
  { light: "#00b894", dark: "#00a888" },
  { light: "#f2a600", dark: "#d28e05" },
  { light: "#ee7fac", dark: "#e24d8b" },
  { light: "#008a17", dark: "#0aac23" },
] as const
