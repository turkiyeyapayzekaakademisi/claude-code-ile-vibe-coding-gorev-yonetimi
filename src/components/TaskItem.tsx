"use client";

import { useId, useState } from "react";
import TaskForm from "./TaskForm";
import { PRIORITY_LABELS } from "@/lib/task-utils";
import type { Priority, Task, TaskInput } from "@/lib/types";

interface TaskItemProps {
  task: Task;
  /** True while a request for this task is in flight: controls are disabled. */
  isBusy: boolean;
  onToggle: (id: string) => Promise<boolean>;
  onUpdate: (id: string, input: TaskInput) => Promise<boolean>;
  onDeleteRequest: (task: Task) => void;
}

const PRIORITY_STYLES: Record<Priority, string> = {
  high: "bg-red-50 text-red-700 ring-red-200",
  medium: "bg-amber-50 text-amber-800 ring-amber-200",
  low: "bg-slate-100 text-slate-700 ring-slate-200",
};

const iconButtonClass =
  "inline-flex size-9 items-center justify-center rounded-lg text-slate-500 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-600 disabled:cursor-wait disabled:opacity-50";

export default function TaskItem({
  task,
  isBusy,
  onToggle,
  onUpdate,
  onDeleteRequest,
}: TaskItemProps) {
  const id = useId();
  const [isEditing, setIsEditing] = useState(false);

  if (isEditing) {
    return (
      <li className="rounded-xl border border-navy-200 bg-white p-4 shadow-sm">
        <p className="mb-3 text-sm font-semibold text-navy-900">Görevi düzenle</p>
        <TaskForm
          mode="edit"
          initialValues={{
            title: task.title,
            description: task.description,
            priority: task.priority,
          }}
          onSubmit={async (input) => {
            const saved = await onUpdate(task.id, input);
            if (saved) setIsEditing(false);
            return saved;
          }}
          onCancel={() => setIsEditing(false)}
        />
      </li>
    );
  }

  return (
    <li
      aria-busy={isBusy || undefined}
      className={`flex items-start gap-3 rounded-xl border bg-white p-4 shadow-sm transition-colors ${
        task.completed ? "border-slate-200 bg-slate-50/80" : "border-slate-200 hover:border-navy-200"
      } ${isBusy ? "opacity-60" : ""}`}
    >
      <input
        id={`${id}-done`}
        type="checkbox"
        checked={task.completed}
        disabled={isBusy}
        onChange={() => void onToggle(task.id)}
        className="mt-0.5 size-5 shrink-0 cursor-pointer accent-navy-700 disabled:cursor-wait"
      />

      <div className="min-w-0 flex-1">
        <label
          htmlFor={`${id}-done`}
          className={`block cursor-pointer font-medium break-words ${
            task.completed ? "text-slate-500 line-through" : "text-navy-950"
          }`}
        >
          {task.title}
        </label>
        {task.description && (
          <p
            className={`mt-1 text-sm break-words whitespace-pre-line ${
              task.completed ? "text-slate-400" : "text-slate-600"
            }`}
          >
            {task.description}
          </p>
        )}
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
          <span
            className={`inline-flex items-center rounded-full px-2 py-0.5 font-medium ring-1 ring-inset ${PRIORITY_STYLES[task.priority]}`}
          >
            <span className="sr-only">Öncelik: </span>
            {PRIORITY_LABELS[task.priority]}
          </span>
          <span className={task.completed ? "text-emerald-700" : "text-slate-500"}>
            {task.completed ? "Tamamlandı" : "Bekliyor"}
          </span>
        </div>
      </div>

      <div className="flex shrink-0 gap-1">
        <button
          type="button"
          onClick={() => setIsEditing(true)}
          disabled={isBusy}
          aria-label={`“${task.title}” görevini düzenle`}
          title="Düzenle"
          className={`${iconButtonClass} hover:bg-navy-50 hover:text-navy-800`}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="size-5">
            <path strokeLinecap="round" strokeLinejoin="round" d="m16.86 4.49 2.65 2.65M4 20l3.6-.8L19.1 7.7a1.5 1.5 0 0 0 0-2.12l-.68-.68a1.5 1.5 0 0 0-2.12 0L4.8 16.4 4 20Z" />
          </svg>
        </button>
        <button
          type="button"
          onClick={() => onDeleteRequest(task)}
          disabled={isBusy}
          aria-label={`“${task.title}” görevini sil`}
          title="Sil"
          className={`${iconButtonClass} hover:bg-red-50 hover:text-red-600`}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="size-5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
          </svg>
        </button>
      </div>
    </li>
  );
}
