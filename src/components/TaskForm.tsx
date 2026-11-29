"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import {
  DESCRIPTION_MAX_LENGTH,
  PRIORITY_LABELS,
  TITLE_MAX_LENGTH,
  hasErrors,
  normalizeTaskInput,
  validateTaskInput,
  type TaskInputErrors,
} from "@/lib/task-utils";
import { PRIORITIES, type Priority, type TaskInput } from "@/lib/types";

interface TaskFormProps {
  mode: "create" | "edit";
  initialValues?: TaskInput;
  /** Resolves to true when the save succeeded; the form keeps its values otherwise. */
  onSubmit: (input: TaskInput) => Promise<boolean>;
  onCancel?: () => void;
}

const inputClass =
  "mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-600 focus:outline-none focus:ring-2 focus:ring-navy-600/20 aria-invalid:border-red-500 aria-invalid:ring-red-500/20";

export default function TaskForm({ mode, initialValues, onSubmit, onCancel }: TaskFormProps) {
  const id = useId();
  const titleRef = useRef<HTMLInputElement>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);

  const [title, setTitle] = useState(initialValues?.title ?? "");
  const [description, setDescription] = useState(initialValues?.description ?? "");
  const [priority, setPriority] = useState<Priority>(initialValues?.priority ?? "medium");
  const [errors, setErrors] = useState<TaskInputErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isEdit = mode === "edit";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const input = normalizeTaskInput({ title, description, priority });
    const nextErrors = validateTaskInput(input);
    setErrors(nextErrors);

    if (hasErrors(nextErrors)) {
      (nextErrors.title ? titleRef : descriptionRef).current?.focus();
      return;
    }

    setIsSubmitting(true);
    const saved = await onSubmit(input);
    // In edit mode a successful save unmounts this form, so only reset when still needed.
    if (!saved || !isEdit) setIsSubmitting(false);
    if (!saved) return;

    if (!isEdit) {
      setTitle("");
      setDescription("");
      setPriority("medium");
      titleRef.current?.focus();
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor={`${id}-title`} className="block text-sm font-medium text-slate-700">
          Başlık <span className="text-red-600" aria-hidden="true">*</span>
        </label>
        <input
          ref={titleRef}
          id={`${id}-title`}
          type="text"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={TITLE_MAX_LENGTH}
          autoFocus={isEdit}
          aria-required="true"
          aria-invalid={errors.title ? true : undefined}
          aria-describedby={errors.title ? `${id}-title-error` : undefined}
          placeholder="Örn. Raporu hazırla"
          className={inputClass}
        />
        {errors.title && (
          <p id={`${id}-title-error`} role="alert" className="mt-1 text-sm text-red-600">
            {errors.title}
          </p>
        )}
      </div>

      <div>
        <label htmlFor={`${id}-description`} className="block text-sm font-medium text-slate-700">
          Açıklama <span className="font-normal text-slate-500">(isteğe bağlı)</span>
        </label>
        <textarea
          ref={descriptionRef}
          id={`${id}-description`}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={DESCRIPTION_MAX_LENGTH}
          rows={3}
          aria-invalid={errors.description ? true : undefined}
          aria-describedby={`${id}-description-hint${errors.description ? ` ${id}-description-error` : ""}`}
          placeholder="Görevle ilgili kısa bir not"
          className={`${inputClass} resize-y`}
        />
        <p id={`${id}-description-hint`} className="mt-1 text-right text-xs text-slate-500 tabular-nums">
          {description.length}/{DESCRIPTION_MAX_LENGTH}
        </p>
        {errors.description && (
          <p id={`${id}-description-error`} role="alert" className="text-sm text-red-600">
            {errors.description}
          </p>
        )}
      </div>

      <div>
        <label htmlFor={`${id}-priority`} className="block text-sm font-medium text-slate-700">
          Öncelik
        </label>
        <select
          id={`${id}-priority`}
          value={priority}
          onChange={(event) => setPriority(event.target.value as Priority)}
          className={inputClass}
        >
          {PRIORITIES.map((value) => (
            <option key={value} value={value}>
              {PRIORITY_LABELS[value]}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap justify-end gap-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-600"
          >
            Vazgeç
          </button>
        )}
        <button
          type="submit"
          disabled={isSubmitting}
          className={`rounded-lg bg-navy-800 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-navy-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-600 disabled:cursor-wait disabled:opacity-70 ${isEdit ? "" : "w-full"}`}
        >
          {isSubmitting ? "Kaydediliyor…" : isEdit ? "Kaydet" : "Görev ekle"}
        </button>
      </div>
    </form>
  );
}
