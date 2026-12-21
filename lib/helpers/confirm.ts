"use client";

import Swal, { type SweetAlertIcon } from "sweetalert2";

interface ConfirmOptions {
  title?: string;
  text?: string;
  confirmText?: string;
  cancelText?: string;
  icon?: SweetAlertIcon;
  danger?: boolean;
}

export async function confirmAction({
  title = "Are you sure?",
  text = "This action cannot be undone.",
  confirmText = "Yes, confirm",
  cancelText = "Cancel",
  icon = "warning",
  danger = false,
}: ConfirmOptions = {}): Promise<boolean> {
  const result = await Swal.fire({
    title,
    text,
    icon,
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: cancelText,
    reverseButtons: true,
    focusCancel: danger,
    background: "#fffaf2",
    color: "#3d2219",
    iconColor: danger ? "#b91c1c" : "#b47d1e",
    confirmButtonColor: danger ? "#b91c1c" : "#5a0b0d",
    cancelButtonColor: "#e8ddd0",
    customClass: {
      popup: "swal-brand-popup",
      cancelButton: "swal-brand-cancel",
      confirmButton: "swal-brand-confirm",
    },
  });

  return result.isConfirmed;
}

export async function confirmDelete(
  label = "this item"
): Promise<boolean> {
  return confirmAction({
    title: `Delete ${label}?`,
    text: "This action cannot be undone.",
    confirmText: "Yes, delete",
    cancelText: "Cancel",
    icon: "warning",
    danger: true,
  });
}
