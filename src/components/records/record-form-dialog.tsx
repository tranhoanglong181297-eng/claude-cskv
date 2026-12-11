"use client"

import { useState } from "react"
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
import { Textarea } from "@/components/ui/textarea"
import type { FilterOption } from "@/components/data-table/toolbar"
import { ApiError, getErrorMessage } from "@/lib/api/client"
import { cn } from "@/lib/utils"

export type FormValues = Record<string, string | boolean>

export type FormField = {
  name: string
  label: string
  type: "text" | "number" | "date" | "textarea" | "select" | "switch"
  options?: readonly FilterOption[]
  required?: boolean
  placeholder?: string
  /** Span both columns of the form grid. */
  wide?: boolean
  visibleWhen?: (values: FormValues) => boolean
}

interface RecordFormDialogProps<TInput> {
  title: string
  fields: FormField[]
  schema: z.ZodType<TInput>
  /** Record being edited, or the default values for a new one. */
  initialValues: Record<string, unknown>
  onSubmit: (input: TInput) => Promise<void>
  onClose: () => void
}

function toFormValues(
  fields: FormField[],
  source: Record<string, unknown>
): FormValues {
  return Object.fromEntries(
    fields.map((field) => {
      const value = source[field.name]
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
}: RecordFormDialogProps<TInput>) {
  const [values, setValues] = useState(() =>
    toFormValues(fields, initialValues)
  )
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  const setValue = (name: string, value: string | boolean) =>
    setValues((prev) => ({ ...prev, [name]: value }))

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()

    const candidate = Object.fromEntries(
      fields.map((field) => {
        const value = values[field.name]
        if (field.type !== "number") return [field.name, value]
        const text = String(value).trim()
        return [field.name, text === "" ? undefined : Number(text)]
      })
    )

    // Client-side validation (the server validates again).
    const parsed = schema.safeParse(candidate)
    if (!parsed.success) {
      const next: Record<string, string> = {}
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0])
        next[key] ??= issue.message
      }
      setErrors(next)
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
      setErrors(next)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => (open ? null : onClose())}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[640px]">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            Các mục có dấu * là bắt buộc.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {errors.root ? (
            <p className="text-sm text-destructive">{errors.root}</p>
          ) : null}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {fields
              .filter((field) => field.visibleWhen?.(values) ?? true)
              .map((field) => {
                const id = `field-${field.name}`
                const value = values[field.name]
                const invalid = Boolean(errors[field.name])

                return (
                  <div
                    key={field.name}
                    className={cn("space-y-2", field.wide && "md:col-span-2")}
                  >
                    {field.type === "switch" ? (
                      <div className="flex items-center gap-3">
                        <Switch
                          id={id}
                          checked={Boolean(value)}
                          onCheckedChange={(checked) =>
                            setValue(field.name, checked)
                          }
                        />
                        <Label htmlFor={id}>{field.label}</Label>
                      </div>
                    ) : (
                      <>
                        <Label htmlFor={id}>
                          {field.label}
                          {field.required ? " *" : ""}
                        </Label>
                        {field.type === "select" ? (
                          <Select
                            value={String(value)}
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
                                placeholder={field.placeholder ?? "Chọn..."}
                              />
                            </SelectTrigger>
                            <SelectContent>
                              {field.options?.map((option) => (
                                <SelectItem
                                  key={option.value}
                                  value={option.value}
                                >
                                  {option.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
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
                            type={field.type}
                            value={String(value)}
                            placeholder={field.placeholder}
                            aria-invalid={invalid}
                            onChange={(event) =>
                              setValue(field.name, event.target.value)
                            }
                          />
                        )}
                      </>
                    )}
                    {errors[field.name] ? (
                      <p className="text-sm text-destructive">
                        {errors[field.name]}
                      </p>
                    ) : null}
                  </div>
                )
              })}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Hủy
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Đang lưu..." : "Lưu"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
