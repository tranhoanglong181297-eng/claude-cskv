"use client"

import { useState } from "react"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

interface ConfirmDialogProps {
  title: string
  description: string
  confirmLabel: string
  onConfirm: () => Promise<void>
  onClose: () => void
  /** When true, a throwing `onConfirm` leaves the dialog open. */
  keepOpenOnError?: boolean
}

export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  onConfirm,
  onClose,
  keepOpenOnError = false,
}: ConfirmDialogProps) {
  const [isBusy, setIsBusy] = useState(false)

  return (
    <AlertDialog open onOpenChange={(open) => (open ? null : onClose())}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isBusy}>Hủy</AlertDialogCancel>
          <AlertDialogAction
            disabled={isBusy}
            onClick={async (event) => {
              event.preventDefault()
              setIsBusy(true)
              let failed = false
              try {
                await onConfirm()
              } catch (error) {
                // Opt-in: keep the dialog open so the user can retry.
                if (!keepOpenOnError) throw error
                failed = true
                setIsBusy(false)
              } finally {
                if (!failed) onClose()
              }
            }}
          >
            {isBusy ? "Đang xử lý..." : confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
