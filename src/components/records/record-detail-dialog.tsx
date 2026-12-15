"use client"

import { z } from "zod"

import { RecordFormDialog, type FormField } from "./record-form-dialog"

export type DetailItem = {
  label: string
  /** Empty values are shown as "—". */
  value: string | null | undefined
  wide?: boolean
}

const noSchema = z.object({})

/**
 * Read-only details for records that are edited in their own dialog. Looks the
 * same as the view mode of RecordFormDialog.
 */
export function RecordDetailDialog({
  title,
  items,
  onEdit,
  onClose,
}: {
  title: string
  items: DetailItem[]
  /** Set only when the user may edit; shows the "Sửa" button. */
  onEdit?: () => void
  onClose: () => void
}) {
  const fields: FormField[] = items.map((item) => ({
    name: item.label,
    label: item.label,
    type: "computed",
    compute: () => item.value ?? "",
    wide: item.wide,
  }))

  return (
    <RecordFormDialog
      title={title}
      viewTitle={title}
      fields={fields}
      schema={noSchema}
      initialValues={{}}
      canEdit={Boolean(onEdit)}
      onEdit={onEdit}
      onSubmit={async () => {}}
      onClose={onClose}
    />
  )
}
