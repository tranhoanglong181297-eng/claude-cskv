"use client"

import { Fragment, useState } from "react"
import { ExternalLink } from "lucide-react"
import type { z } from "zod"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import type { FilterOption } from "@/components/data-table/toolbar"
import {
  MultiCheckField,
  MultiCheckView,
} from "@/components/records/multi-check-field"
import { ImageField, ImageView } from "@/components/records/image-field"
import { ImagesField, ImagesView } from "@/components/records/images-field"
import {
  ListField,
  ListView,
  type ListItem,
  type ListItemField,
  type ReadOnlyItem,
} from "@/components/records/list-field"
import { LocationField } from "@/components/records/location-field"
import {
  OptionEntriesField,
  OptionEntriesView,
  type OptionEntryField,
} from "@/components/records/option-entries-field"
import { OptionLabel } from "@/components/records/option-label"
import {
  PhoneListField,
  PhoneListView,
} from "@/components/records/phone-list-field"
import { ApiError, getErrorMessage } from "@/lib/api/client"
import {
  formatCoordinates,
  googleMapsUrl,
  parseCoordinates,
} from "@/lib/coordinates"
import { maskDateInput } from "@/lib/date-input"
import { formatDate, formatMoney } from "@/lib/format"
import { maskMoneyInput } from "@/lib/money-input"
import { cn } from "@/lib/utils"

export type FormValues = Record<
  string,
  string | boolean | string[] | ListItem[]
>

export type CustomFieldProps = {
  id: string
  label: string
  value: ListItem[]
  /** Read-only mode. */
  viewing: boolean
  canEdit: boolean
  record: Record<string, unknown>
  /** Current values of the whole form. */
  values: FormValues
  onChange: (value: ListItem[]) => void
  onError: (message: string) => void
}

export type FormField = {
  name: string
  label: string
  type:
    | "text"
    | "number"
    | "date"
    /** Date typed as dd/MM/yyyy whatever the browser language is; the schema
     * must accept that form and the stored yyyy-MM-dd. */
    | "datetext"
    /** Amount in VND, typed and shown with thousands separators. */
    | "money"
    | "textarea"
    | "select"
    | "switch"
    | "image"
    /** Several photos; the value is a list of saved ids and new data URLs. */
    | "images"
    | "location"
    | "list"
    /** Phone numbers with a note each; the value is a list of { so, ghiChu }. */
    | "phones"
    /** Multi-select (checkbox list); the value is an array of option values. */
    | "multiselect"
    /**
     * Multi-select where every chosen option has its own inputs; the value is
     * a list of entries, each with the option under `entryOptionKey`.
     */
    | "optionentries"
    /** A list value drawn by the field itself (`render`). */
    | "custom"
    /** Read-only value derived from the other fields; never submitted. */
    | "computed"
  compute?: (values: FormValues, record: Record<string, unknown>) => string
  /** Custom fields. */
  render?: (props: CustomFieldProps) => React.ReactNode
  /**
   * Location fields: the two record properties (both numbers, or both null).
   * `name` only identifies the text input.
   */
  latName?: string
  lngName?: string
  /** List fields: the text inputs of one entry. */
  itemFields?: readonly ListItemField[]
  /** "optionentries" fields: the entry property holding the chosen option. */
  entryOptionKey?: string
  /** "optionentries" fields: the inputs of one chosen option. */
  entryFields?: readonly OptionEntryField[]
  /** List fields: entries this draws (not null) are read-only and kept. */
  readOnlyItem?: ReadOnlyItem
  /** Image fields: URL of the already saved image, and upload limits. */
  imageSrc?: (record: Record<string, unknown>) => string
  /** Images fields: URL of one saved photo, and the most photos allowed. */
  imageUrl?: (record: Record<string, unknown>, imageId: string) => string
  maxCount?: number
  maxBytes?: number
  typeError?: string
  sizeError?: string
  /** Image fields: also accept an image pasted from the clipboard. */
  pasteable?: boolean
  options?: readonly FilterOption[]
  /**
   * Select fields: the options offered for the current values (view mode uses
   * `options`). A choice that is no longer offered is cleared.
   */
  optionsWhen?: (values: FormValues) => readonly FilterOption[]
  /** Select fields: placeholder while `optionsWhen` offers nothing. */
  emptyOptionsText?: string
  required?: boolean
  /** Marks the field as required for the current values; the schema checks. */
  requiredWhen?: (values: FormValues) => boolean
  placeholder?: string
  /** Value the server only lets editors see (view mode shows a notice). */
  restricted?: boolean
  /** Span both columns of the form grid. */
  wide?: boolean
  /**
   * Show above the grid: an image field as the portrait on the left, the other
   * header fields stacked beside it.
   */
  header?: boolean
  visibleWhen?: (values: FormValues) => boolean
  /** View mode also follows `visibleWhen` (default: shown, empty as "—"). */
  hideInView?: boolean
  /** Select fields: offer "Bỏ chọn" to go back to empty. */
  clearable?: boolean
  /** Consecutive fields with the same key are shown on one row. */
  row?: string
  /** Name of the tab holding this field; fields without one stay above the
   * tabs. */
  tab?: string
  /** Heading shown above this field, to label a group of fields. */
  section?: string
  /** Number fields: submit null (not undefined) when empty, so clearing saves. */
  nullWhenEmpty?: boolean
  /** Text fields: accept digits only, and at most this many characters. */
  digitsOnly?: boolean
  maxLength?: number
  /** Shown only in view mode, never in the form. */
  viewOnly?: boolean
  /** While editing this saved record, the field is shown but not editable. */
  readOnlyWhen?: (record: Record<string, unknown>) => boolean
}

interface RecordFormDialogProps<TInput> {
  title: string
  fields: FormField[]
  schema: z.ZodType<TInput>
  /** Record being edited, or the default values for a new one. */
  initialValues: Record<string, unknown>
  onSubmit: (input: TInput) => Promise<void>
  onClose: () => void
  /** Set to open read-only under this title; `title` is used once editing. */
  viewTitle?: string
  /** View mode: whether the user may switch to editing. */
  canEdit?: boolean
  /** View mode: "Sửa" calls this instead of editing in this dialog. */
  onEdit?: () => void
  /** View mode: no "Sửa" for this record, whatever the user may edit. */
  locked?: boolean
  /** View mode: extra buttons next to "Sửa" and "Đóng". */
  extraActions?: React.ReactNode
  className?: string
}

const isListLike = (field: FormField) =>
  field.type === "list" ||
  field.type === "phones" ||
  field.type === "multiselect" ||
  field.type === "optionentries" ||
  field.type === "images" ||
  field.type === "custom"

const EMPTY = "—"
const RESTRICTED = "Chỉ quản trị viên được xem"

/** Read-only rendering of one field, styled like its input. */
function FieldView({
  id,
  field,
  value,
  record,
  canEdit,
}: {
  id: string
  field: FormField
  value: string
  record: Record<string, unknown>
  canEdit: boolean
}) {
  // The server omits restricted locations, so "empty" would be misleading.
  const hidden =
    field.restricted && !canEdit && (field.type === "location" || value !== "")

  if (field.type === "image") {
    return (
      <ImageView
        id={id}
        src={value && !hidden ? field.imageSrc?.(record) : undefined}
        alt={field.label}
        emptyText={hidden ? RESTRICTED : undefined}
      />
    )
  }

  if (hidden) return <Input id={id} readOnly value={RESTRICTED} />

  if (field.type === "select") {
    const option = field.options?.find((item) => item.value === value)
    return (
      <div
        id={id}
        className="flex min-h-9 w-full items-center rounded-md border border-input px-3 py-1 text-sm shadow-xs"
      >
        {option ? <OptionLabel option={option} /> : EMPTY}
      </div>
    )
  }

  if (field.type === "textarea") {
    return <Textarea id={id} readOnly value={value || EMPTY} />
  }

  const text =
    field.type === "date"
      ? formatDate(value)
      : field.type === "money"
        ? formatMoney(value)
        : value
  const parsed =
    field.type === "location" && value ? parseCoordinates(value) : null

  return (
    <>
      <Input id={id} readOnly value={text || EMPTY} />
      {parsed && "point" in parsed ? (
        <Button asChild variant="link" size="sm" className="px-0">
          <a
            href={googleMapsUrl(parsed.point)}
            target="_blank"
            rel="noopener noreferrer"
            referrerPolicy="no-referrer"
          >
            <ExternalLink className="h-4 w-4" />
            Mở trên Google Maps
          </a>
        </Button>
      ) : null}
    </>
  )
}

function toFormValues(
  fields: FormField[],
  source: Record<string, unknown>
): FormValues {
  return Object.fromEntries(
    fields.map((field) => {
      if (field.type === "location") {
        const lat = source[field.latName!]
        const lng = source[field.lngName!]
        const hasPoint = typeof lat === "number" && typeof lng === "number"
        return [field.name, hasPoint ? formatCoordinates({ lat, lng }) : ""]
      }
      const value = source[field.name]
      if (isListLike(field)) {
        return [field.name, Array.isArray(value) ? value : []]
      }
      if (field.type === "datetext") {
        return [field.name, formatDate(String(value ?? ""))]
      }
      if (field.type === "money") {
        return [field.name, maskMoneyInput(String(value ?? ""))]
      }
      return [
        field.name,
        field.type === "switch" ? Boolean(value) : String(value ?? ""),
      ]
    })
  )
}

/** Mount only while open so the form state starts fresh every time. */
export function RecordFormDialog<TInput>({
  title,
  fields,
  schema,
  initialValues,
  onSubmit,
  onClose,
  viewTitle,
  canEdit = false,
  locked = false,
  onEdit,
  extraActions,
  className,
}: RecordFormDialogProps<TInput>) {
  const [isViewing, setIsViewing] = useState(viewTitle !== undefined)
  const [values, setValues] = useState(() =>
    toFormValues(fields, initialValues)
  )
  const [errors, setErrors] = useState<Record<string, string>>({})
  // View mode lists every field, also those the form currently hides.
  const visibleFields = fields.filter((field) =>
    isViewing
      ? !field.hideInView || (field.visibleWhen?.(values) ?? true)
      : !field.viewOnly && (field.visibleWhen?.(values) ?? true)
  )
  // A tab without visible fields is not offered.
  const tabs = [...new Set(visibleFields.flatMap((field) => field.tab ?? []))]
  const [chosenTab, setActiveTab] = useState("")
  const activeTab = tabs.includes(chosenTab) ? chosenTab : tabs[0]

  /** Show the errors, opening the tab of the first one if none is in sight. */
  function showErrors(next: Record<string, string>) {
    setErrors(next)
    const wrong = fields.filter((field) => next[field.name])
    if (wrong.some((field) => !field.tab || field.tab === activeTab)) return
    if (wrong[0]?.tab) setActiveTab(wrong[0].tab)
  }
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Fields that become hidden are cleared, so no stale value is submitted.
  const setValue = (name: string, value: FormValues[string]) =>
    setValues((prev) => {
      const next = { ...prev, [name]: value }
      for (const field of fields) {
        if (field.visibleWhen && !field.visibleWhen(next)) {
          next[field.name] =
            field.type === "switch" ? false : isListLike(field) ? [] : ""
        }
        if (
          field.optionsWhen &&
          !field.optionsWhen(next).some((o) => o.value === next[field.name])
        ) {
          next[field.name] = ""
        }
      }
      return next
    })

  // Cancelling an edit started from view mode goes back to viewing.
  function handleCancel() {
    if (viewTitle === undefined) return onClose()
    setValues(toFormValues(fields, initialValues))
    setErrors({})
    setIsViewing(true)
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (isViewing) return

    const candidate: Record<string, unknown> = {}
    for (const field of fields) {
      if (field.type === "computed") continue
      const value = values[field.name]
      const text = String(value).trim()
      if (isListLike(field)) {
        candidate[field.name] = value
      } else if (field.type === "location") {
        const parsed = text ? parseCoordinates(text) : null
        if (parsed && "error" in parsed) {
          setErrors({ [field.name]: parsed.error })
          return
        }
        // null (not undefined) so that clearing is saved.
        candidate[field.latName!] = parsed?.point.lat ?? null
        candidate[field.lngName!] = parsed?.point.lng ?? null
      } else if (field.type === "number") {
        candidate[field.name] =
          text === "" ? (field.nullWhenEmpty ? null : undefined) : Number(text)
      } else {
        candidate[field.name] = value
      }
    }

    // Client-side validation (the server validates again).
    const parsed = schema.safeParse(candidate)
    if (!parsed.success) {
      const next: Record<string, string> = {}
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0])
        next[key] ??= issue.message
      }
      showErrors(next)
      return
    }

    setIsSubmitting(true)
    setErrors({})
    try {
      await onSubmit(parsed.data)
      onClose()
    } catch (error) {
      const next: Record<string, string> = { root: getErrorMessage(error) }
      if (error instanceof ApiError && error.errors) {
        for (const [key, messages] of Object.entries(error.errors)) {
          if (messages?.[0]) next[key] = messages[0]
        }
      }
      showErrors(next)
    } finally {
      setIsSubmitting(false)
    }
  }

  function renderField(field: FormField) {
    const id = `field-${field.name}`
    const viewing = isViewing || Boolean(field.readOnlyWhen?.(initialValues))
    const value = values[field.name]
    const invalid = Boolean(errors[field.name])
    const options = field.optionsWhen?.(values) ?? field.options
    const required = field.required || field.requiredWhen?.(values)

    return (
      <div
        key={field.name}
        className={cn("space-y-2", field.wide && "md:col-span-2")}
      >
        {field.type === "computed" ? (
          <>
            <Label htmlFor={id}>{field.label}</Label>
            <Input
              id={id}
              readOnly
              tabIndex={viewing ? undefined : -1}
              className={cn(!viewing && "bg-muted")}
              value={field.compute!(values, initialValues) || EMPTY}
            />
          </>
        ) : field.type === "multiselect" ? (
          viewing ? (
            <MultiCheckView
              label={field.label}
              options={field.options ?? []}
              selected={value as string[]}
            />
          ) : (
            <>
              <MultiCheckField
                id={id}
                label={field.label}
                required={field.required}
                options={field.options ?? []}
                selected={value as string[]}
                invalid={invalid}
                onChange={(next) => {
                  setValue(field.name, next)
                  setErrors((prev) => ({ ...prev, [field.name]: "" }))
                }}
              />
            </>
          )
        ) : field.type === "optionentries" ? (
          viewing ? (
            <OptionEntriesView
              label={field.label}
              options={field.options ?? []}
              optionKey={field.entryOptionKey!}
              entryFields={field.entryFields ?? []}
              entries={value as ListItem[]}
            />
          ) : (
            <OptionEntriesField
              id={id}
              label={field.label}
              required={field.required}
              options={field.options ?? []}
              optionKey={field.entryOptionKey!}
              entryFields={field.entryFields ?? []}
              entries={value as ListItem[]}
              invalid={invalid}
              onChange={(next) => {
                setValue(field.name, next)
                setErrors((prev) => ({ ...prev, [field.name]: "" }))
              }}
            />
          )
        ) : field.type === "custom" ? (
          field.render!({
            id,
            label: field.label,
            value: value as ListItem[],
            viewing,
            canEdit,
            record: initialValues,
            values,
            onChange: (next) => {
              setValue(field.name, next)
              setErrors((prev) => ({ ...prev, [field.name]: "" }))
            },
            onError: (message) =>
              setErrors((prev) => ({ ...prev, [field.name]: message })),
          })
        ) : field.type === "images" ? (
          <>
            <Label htmlFor={id}>{field.label}</Label>
            {viewing ? (
              field.restricted && !canEdit ? (
                <Input id={id} readOnly value={RESTRICTED} />
              ) : (
                <ImagesView
                  label={field.label}
                  values={value as string[]}
                  savedSrc={(imageId) => field.imageUrl!(initialValues, imageId)}
                />
              )
            ) : (
              <ImagesField
                id={id}
                label={field.label}
                values={value as string[]}
                savedSrc={(imageId) => field.imageUrl!(initialValues, imageId)}
                maxBytes={field.maxBytes ?? 2 * 1024 * 1024}
                maxCount={field.maxCount ?? 10}
                typeError={
                  field.typeError ?? "Chỉ chấp nhận ảnh định dạng PNG hoặc JPG"
                }
                sizeError={field.sizeError ?? "Dung lượng ảnh quá lớn"}
                onChange={(next) => {
                  setValue(field.name, next)
                  setErrors((prev) => ({ ...prev, [field.name]: "" }))
                }}
                onError={(message) =>
                  setErrors((prev) => ({ ...prev, [field.name]: message }))
                }
              />
            )}
          </>
        ) : field.type === "phones" ? (
          viewing ? (
            <PhoneListView label={field.label} rows={value as ListItem[]} />
          ) : (
            <PhoneListField
              id={id}
              label={field.label}
              rows={value as ListItem[]}
              invalid={invalid}
              onChange={(next) => {
                setValue(field.name, next)
                setErrors((prev) => ({ ...prev, [field.name]: "" }))
              }}
            />
          )
        ) : field.type === "list" ? (
          viewing ? (
            <ListView
              label={field.label}
              itemFields={field.itemFields!}
              items={value as ListItem[]}
              readOnlyItem={field.readOnlyItem}
            />
          ) : (
            <ListField
              id={id}
              label={field.label}
              itemFields={field.itemFields!}
              items={value as ListItem[]}
              readOnlyItem={field.readOnlyItem}
              onChange={(next) => setValue(field.name, next)}
            />
          )
        ) : viewing && field.type !== "switch" ? (
          <>
            <Label htmlFor={id}>{field.label}</Label>
            <FieldView
              id={id}
              field={field}
              value={String(value)}
              record={initialValues}
              canEdit={canEdit}
            />
          </>
        ) : field.type === "switch" ? (
          <div className="flex items-center gap-3">
            <Switch
              id={id}
              checked={Boolean(value)}
              disabled={viewing}
              onCheckedChange={(checked) =>
                setValue(field.name, checked)
              }
            />
            <Label htmlFor={id}>{field.label}</Label>
          </div>
        ) : (
          <>
            <Label
              htmlFor={field.type === "location" ? undefined : id}
            >
              {field.label}
              {required ? " *" : ""}
            </Label>
            {field.type === "location" ? (
              <LocationField
                id={id}
                value={String(value)}
                invalid={invalid}
                onChange={(next) => {
                  setValue(field.name, next)
                  setErrors((prev) => ({ ...prev, [field.name]: "" }))
                }}
              />
            ) : field.type === "image" ? (
              <ImageField
                id={id}
                value={String(value)}
                savedSrc={field.imageSrc?.(initialValues)}
                maxBytes={field.maxBytes}
                typeError={field.typeError}
                sizeError={field.sizeError}
                pasteable={field.pasteable}
                onChange={(next) => {
                  setValue(field.name, next)
                  setErrors((prev) => ({ ...prev, [field.name]: "" }))
                }}
                onError={(message) =>
                  setErrors((prev) => ({
                    ...prev,
                    [field.name]: message,
                  }))
                }
              />
            ) : field.type === "select" ? (
              <>
              <Select
                value={String(value)}
                disabled={options?.length === 0}
                onValueChange={(next) =>
                  setValue(field.name, next)
                }
              >
                <SelectTrigger
                  id={id}
                  className="w-full"
                  aria-invalid={invalid}
                >
                  <SelectValue
                    placeholder={
                      (options?.length === 0
                        ? field.emptyOptionsText
                        : undefined) ??
                      field.placeholder ??
                      "Chọn..."
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {options?.map((option) => (
                    <SelectItem
                      key={option.value}
                      value={option.value}
                    >
                      <OptionLabel option={option} />
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {field.clearable && value ? (
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  className="h-auto px-0"
                  onClick={() => setValue(field.name, "")}
                >
                  Bỏ chọn
                </Button>
              ) : null}
              </>
            ) : field.type === "textarea" ? (
              <Textarea
                id={id}
                value={String(value)}
                placeholder={field.placeholder}
                aria-invalid={invalid}
                onChange={(event) =>
                  setValue(field.name, event.target.value)
                }
              />
            ) : (
              <Input
                id={id}
                type={
                  field.type === "datetext" || field.type === "money"
                    ? "text"
                    : field.type
                }
                value={String(value)}
                placeholder={
                  field.placeholder ??
                  (field.type === "datetext" ? "dd/MM/yyyy" : undefined)
                }
                maxLength={field.maxLength}
                inputMode={
                  field.digitsOnly ||
                  field.type === "datetext" ||
                  field.type === "money"
                    ? "numeric"
                    : undefined
                }
                aria-invalid={invalid}
                onChange={(event) =>
                  setValue(
                    field.name,
                    field.type === "datetext"
                      ? maskDateInput(event.target.value, String(value))
                      : field.type === "money"
                        ? maskMoneyInput(event.target.value)
                        : field.digitsOnly
                          ? event.target.value.replace(/\D/g, "")
                          : event.target.value
                  )
                }
              />
            )}
          </>
        )}
        {errors[field.name] ? (
          <p className="text-sm whitespace-pre-line text-destructive">
            {errors[field.name]}
          </p>
        ) : null}
      </div>
    )
  }

  const portrait = visibleFields.find(
    (field) => field.header && field.type === "image"
  )
  const headerFields = visibleFields.filter(
    (field) => field.header && field !== portrait
  )
  // Fields sharing a `row` key are rendered together on one line.
  const toGridItems = (tab?: string) => visibleFields
    .filter((field) => !field.header && field.tab === tab)
    .reduce<(FormField | FormField[])[]>((items, field) => {
      const last = items[items.length - 1]
      if (field.row && Array.isArray(last) && last[0].row === field.row) {
        last.push(field)
      } else {
        items.push(field.row ? [field] : field)
      }
      return items
    }, [])

  return (
    <Dialog open onOpenChange={(open) => (open ? null : onClose())}>
      <DialogContent
        className={cn(
          "max-h-[90vh] overflow-y-auto sm:max-w-[640px]",
          className
        )}
        onOpenAutoFocus={(event) => {
          if (!isViewing) return
          // Focus the dialog itself, not the first read-only value.
          event.preventDefault()
          ;(event.currentTarget as HTMLElement).focus()
        }}
      >
        <DialogHeader>
          <DialogTitle>{isViewing ? viewTitle : title}</DialogTitle>
          <DialogDescription className={cn(isViewing && "sr-only")}>
            {isViewing
              ? "Thông tin chỉ để xem."
              : "Các mục có dấu * là bắt buộc."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {errors.root ? (
            <p className="text-sm text-destructive">{errors.root}</p>
          ) : null}

          {portrait || headerFields.length > 0 ? (
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              {portrait ? (
                <div className="shrink-0 self-center sm:self-start">
                  {renderField(portrait)}
                </div>
              ) : null}
              <div className="min-w-0 flex-1 space-y-4">
                {headerFields.map(renderField)}
              </div>
            </div>
          ) : null}

          {[undefined, ...(activeTab ? [activeTab] : [])].map((tab) => (
          <Fragment key={tab ?? "main"}>
          {tab ? (
            <Tabs value={tab} onValueChange={setActiveTab}>
              <TabsList className="h-auto! w-full flex-wrap justify-start">
                {tabs.map((name) => (
                  <TabsTrigger
                    key={name}
                    value={name}
                    className={cn(
                      "cursor-pointer",
                      fields.some((f) => f.tab === name && errors[f.name]) &&
                        "text-destructive!"
                    )}
                  >
                    {name}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          ) : null}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {toGridItems(tab).map((item) => {
              const first = Array.isArray(item) ? item[0] : item
              const heading = first.section ? (
                <p
                  key="section"
                  className="border-b pt-2 pb-1 text-sm font-semibold md:col-span-2"
                >
                  {first.section}
                </p>
              ) : null
              return (
                <Fragment key={first.name}>
                  {heading}
                  {Array.isArray(item) ? (
                <div
                  key={item[0].row}
                  className="grid grid-cols-1 gap-4 sm:grid-cols-3 md:col-span-2"
                >
                  {item.map(renderField)}
                </div>
              ) : (
                renderField(item)
              )}
                </Fragment>
              )
            })}
          </div>
          </Fragment>
          ))}

          {/* Keys stop React from turning the clicked "Sửa" into "Lưu",
              which would submit the form on the same click. */}
          <div className="flex justify-end gap-2 pt-2">
            {isViewing ? (
              <>
                {extraActions}
                {canEdit && !locked ? (
                  <Button
                    key="edit"
                    type="button"
                    onClick={onEdit ?? (() => setIsViewing(false))}
                  >
                    Sửa
                  </Button>
                ) : null}
                <Button
                  key="close"
                  type="button"
                  variant="outline"
                  onClick={onClose}
                >
                  Đóng
                </Button>
              </>
            ) : (
              <>
                <Button
                  key="cancel"
                  type="button"
                  variant="outline"
                  onClick={handleCancel}
                  disabled={isSubmitting}
                >
                  Hủy
                </Button>
                <Button key="save" type="submit" disabled={isSubmitting}>
                  {isSubmitting ? "Đang lưu..." : "Lưu"}
                </Button>
              </>
            )}
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
