/** Full dates typed as dd/MM/yyyy and stored as yyyy-MM-dd. */

const pad = (text: string) => text.padStart(2, "0")

/**
 * "5/3/2020", "05/03/2020" or "2020-03-05" to "2020-03-05"; null when the text
 * is not a real date between 1900 and 2100.
 */
export function toIsoDate(input: string): string | null {
  const text = input.trim()
  const typed = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text)
  const iso = typed
    ? `${typed[3]}-${pad(typed[2])}-${pad(typed[1])}`
    : /^\d{4}-\d{2}-\d{2}$/.test(text)
      ? text
      : null
  if (!iso) return null
  const year = Number(iso.slice(0, 4))
  if (year < 1900 || year > 2100) return null
  const date = new Date(`${iso}T00:00:00Z`)
  // 31/02 would roll over into March.
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(iso)
    ? iso
    : null
}

/** Adds the slashes while typing at the end; other edits are left alone. */
export function maskDateInput(next: string, previous: string): string {
  const text = next.replace(/[^\d/]/g, "").slice(0, 10)
  const typedAtEnd = next.length > previous.length && next.startsWith(previous)
  if (!typedAtEnd) return text
  return text
    .replace(/^(\d)\//, "0$1/")
    .replace(/^(\d{2}\/)(\d)\//, "$10$2/")
    .replace(/^(\d{2})(\d)/, "$1/$2")
    .replace(/^(\d{2}\/\d{2})(\d)/, "$1/$2")
    .slice(0, 10)
}
