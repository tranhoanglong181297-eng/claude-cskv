"use client"

import { useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Loader2, Mail } from "lucide-react"
import { getFirebaseAuthErrorMessage, resetPassword } from "@/lib/firebase/auth"

const forgotPasswordSchema = z.object({
  email: z.string().email("Vui lòng nhập email hợp lệ."),
})

type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>

export function ForgotPasswordForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const [isSent, setIsSent] = useState(false)

  const form = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: "",
    },
  })

  async function onSubmit(values: ForgotPasswordValues) {
    try {
      await toast.promise(resetPassword(values.email), {
        loading: "Đang gửi email đặt lại mật khẩu...",
        success: () => {
          setIsSent(true)
          return (
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-green-500" />
              Đã gửi email đặt lại mật khẩu. Vui lòng kiểm tra hộp thư.
            </div>
          )
        },
        error: (err) => getFirebaseAuthErrorMessage(err),
      })
    } catch {
      // error handled by toast.promise
    }
  }

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-xl">Quên mật khẩu?</CardTitle>
          <CardDescription>
            Nhập email, hệ thống sẽ gửi đường dẫn để đặt lại mật khẩu
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isSent ? (
            <div className="flex flex-col items-center gap-4 py-4 text-center">
              <div className="flex size-12 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30">
                <Mail className="size-6 text-green-600 dark:text-green-400" />
              </div>
              <div className="space-y-1">
                <p className="font-medium">Kiểm tra email của bạn</p>
                <p className="text-sm text-muted-foreground">
                  Đường dẫn đặt lại mật khẩu đã được gửi tới email của bạn.
                </p>
              </div>
              <Button
                variant="outline"
                className="cursor-pointer"
                onClick={() => {
                  setIsSent(false)
                  form.reset()
                }}
              >
                Gửi lại
              </Button>
            </div>
          ) : (
            <form onSubmit={form.handleSubmit(onSubmit)}>
              <div className="grid gap-6">
                <div className="grid gap-3">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="email@vidu.com"
                    disabled={form.formState.isSubmitting}
                    {...form.register("email")}
                  />
                  {form.formState.errors.email && (
                    <p className="text-sm text-destructive">
                      {form.formState.errors.email.message}
                    </p>
                  )}
                </div>
                <Button
                  type="submit"
                  className="w-full cursor-pointer"
                  disabled={form.formState.isSubmitting}
                >
                  {form.formState.isSubmitting && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Gửi đường dẫn đặt lại
                </Button>
                <div className="text-center text-sm">
                  Đã nhớ mật khẩu?{" "}
                  <a href="/sign-in" className="underline underline-offset-4">
                    Quay lại đăng nhập
                  </a>
                </div>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
