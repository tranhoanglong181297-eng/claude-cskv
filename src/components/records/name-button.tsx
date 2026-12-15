/** A record's name in a table; clicking it opens the details. */
export function NameButton({
  onClick,
  children,
}: {
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      className="cursor-pointer rounded-sm text-left underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-2 focus-visible:outline-ring"
      onClick={onClick}
    >
      {children}
    </button>
  )
}
