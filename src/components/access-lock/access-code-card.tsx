"use client"

import { useEffect, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { api, ApiError, getErrorMessage } from "@/lib/api/client"
import {
  ACCESS_CODE_LENGTH,
  changeCodeSchema,
  type AccessCodeInfo,
  type ChangeCodeInput,
} from "@/lib/access-lock/types"
import { formatDateTime } from "@/lib/format"

const EMPTY: ChangeCodeInput = { code: "", confirmCode: "", password: "" }

const FIELDS = [
  { name: "code", label: "Mã mới (6 chữ số)" },
  { name: "confirmCode", label: "Nhập lại mã mới" },
  { name: "password", label: "Mật khẩu tài khoản của bạn" },
] as const

/** Create or change the access code of a locked module. */
export function AccessCodeCard({
  url,
  title,
  description,
  onSaved,
}: {
  /** Code route of the module, e.g. "/api/admin/nghi-van-code". */
  url: string
  title: string
  description: string
  onSaved?: () => void
}) {
  const [info, setInfo] = useState<AccessCodeInfo | null>(null)
  const [loadError, setLoadError] = useState("")
  const form = useForm<ChangeCodeInput>({
    resolver: zodResolver(changeCodeSchema),
    defaultValues: EMPTY,
  })
  const { errors, isSubmitting } = form.formState

  useEffect(() => {
    api
      .get<AccessCodeInfo>(url)
      .then((result) => setInfo(result.data))
      .catch((error) => setLoadError(getErrorMessage(error)))
  }, [url])

  const save = form.handleSubmit(async (values) => {
    try {
      const result = await api.put<AccessCodeInfo>(url, values)
      setInfo(result.data)
      form.reset(EMPTY)
      toast.success(result.message)
      onSaved?.()
    } catch (error) {
      if (error instanceof ApiError && error.errors?.password) {
        form.setError("password", { message: error.errors.password[0] })
      } else {
        toast.error(getErrorMessage(error))
      }
    }
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>
          {description}{" "}
          {loadError
            ? loadError
            : !info
              ? "Đang tải..."
              : info.configured
                ? `Thay đổi lần cuối: ${formatDateTime(info.updatedAt)} bởi ${info.updatedBy}.`
                : "Chưa có mã."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={save} className="max-w-sm space-y-4" noValidate>
          {FIELDS.map(({ name, label }) => (
            <div key={name} className="space-y-2">
              <Label htmlFor={`access-${name}`}>{label}</Label>
              <Input
                id={`access-${name}`}
                type="password"
                autoComplete={
                  name === "password" ? "current-password" : "new-password"
                }
                inputMode={name === "password" ? undefined : "numeric"}
                maxLength={name === "password" ? undefined : ACCESS_CODE_LENGTH}
                aria-invalid={Boolean(errors[name])}
                {...form.register(name)}
              />
              {errors[name] ? (
                <p className="text-sm text-destructive">
                  {errors[name].message}
                </p>
              ) : null}
            </div>
          ))}
          <Button type="submit" disabled={isSubmitting || !info}>
            {isSubmitting
              ? "Đang lưu..."
              : info?.configured
                ? "Đổi mã"
                : "Tạo mã"}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
