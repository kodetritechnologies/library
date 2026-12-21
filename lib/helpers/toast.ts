"use client";

import toast, { type ToastOptions } from "react-hot-toast";

export function notifySuccess(message: string, options?: ToastOptions) {
  return toast.success(message, options);
}

export function notifyError(message: string, options?: ToastOptions) {
  return toast.error(message, options);
}

export function notifyInfo(message: string, options?: ToastOptions) {
  return toast(message, {
    icon: "ℹ️",
    ...options,
  });
}

export function notifyLoading(message: string, options?: ToastOptions) {
  return toast.loading(message, options);
}

export function notifyDismiss(toastId?: string) {
  toast.dismiss(toastId);
}

export function notifyApiError(
  error: unknown,
  fallback = "Something went wrong. Please try again."
) {
  if (error instanceof Error && error.message) {
    return notifyError(error.message);
  }
  return notifyError(fallback);
}
