"use client";

import { useId } from "react";

interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Native modal <dialog>: the browser handles focus trapping, Escape and
 * restoring focus. Buttons close it via <form method="dialog">, and the
 * returnValue tells us which one was chosen (Escape leaves it empty).
 */
export default function ConfirmDialog({
  title,
  message,
  confirmLabel,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const titleId = useId();
  const messageId = useId();

  return (
    <dialog
      ref={(el) => {
        if (el && !el.open) el.showModal();
      }}
      aria-labelledby={titleId}
      aria-describedby={messageId}
      onClose={(event) => {
        if (event.currentTarget.returnValue === "confirm") onConfirm();
        else onCancel();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-xl bg-white p-6 shadow-xl backdrop:bg-navy-950/50"
    >
      <h2 id={titleId} className="text-lg font-semibold text-navy-900">
        {title}
      </h2>
      <p id={messageId} className="mt-2 text-sm text-slate-600">
        {message}
      </p>
      <form method="dialog" className="mt-6 flex justify-end gap-2">
        <button
          value="cancel"
          autoFocus
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-600"
        >
          Vazgeç
        </button>
        <button
          value="confirm"
          className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
        >
          {confirmLabel}
        </button>
      </form>
    </dialog>
  );
}
