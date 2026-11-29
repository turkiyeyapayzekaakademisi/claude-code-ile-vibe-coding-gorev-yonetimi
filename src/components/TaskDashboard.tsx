"use client";

import { useState } from "react";
import AlertMessage from "./AlertMessage";
import ConfirmDialog from "./ConfirmDialog";
import EmptyState from "./EmptyState";
import FilterTabs from "./FilterTabs";
import LogoutButton from "./LogoutButton";
import StatsCards from "./StatsCards";
import TaskForm from "./TaskForm";
import TaskList from "./TaskList";
import { FILTER_LABELS, filterTasks } from "@/lib/task-utils";
import type { Task, TaskFilter } from "@/lib/types";
import { useTasks } from "@/lib/use-tasks";

export default function TaskDashboard({ userEmail }: { userEmail: string }) {
  const {
    tasks,
    stats,
    loadState,
    loadError,
    notice,
    busyIds,
    reload,
    dismissNotice,
    addTask,
    updateTask,
    toggleTask,
    deleteTask,
  } = useTasks();
  const [filter, setFilter] = useState<TaskFilter>("all");
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);

  const isReady = loadState === "ready";
  const visibleTasks = filterTasks(tasks, filter);

  function renderTaskArea() {
    if (loadState === "loading") {
      return (
        <div
          role="status"
          className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center"
        >
          <span
            aria-hidden="true"
            className="mx-auto block size-8 animate-spin rounded-full border-2 border-navy-200 border-t-navy-700"
          />
          <p className="mt-3 text-sm font-medium text-slate-600">Görevler yükleniyor…</p>
        </div>
      );
    }

    if (loadState === "error") {
      return (
        <AlertMessage
          message={loadError ?? "Görevler yüklenemedi."}
          action={{ label: "Tekrar dene", onClick: reload }}
        />
      );
    }

    if (tasks.length === 0) {
      return (
        <EmptyState
          title="Henüz görev yok"
          message="İlk görevinizi soldaki formdan ekleyebilirsiniz."
        />
      );
    }

    if (visibleTasks.length === 0) {
      return (
        <EmptyState
          title={`“${FILTER_LABELS[filter]}” filtresinde görev yok`}
          message="Başka bir filtre seçerek diğer görevleri görebilirsiniz."
        />
      );
    }

    return (
      <TaskList
        tasks={visibleTasks}
        busyIds={busyIds}
        onToggle={toggleTask}
        onUpdate={updateTask}
        onDeleteRequest={setTaskToDelete}
      />
    );
  }

  return (
    <div className="min-h-screen">
      <header className="bg-navy-900 text-white">
        <div className="mx-auto flex max-w-5xl items-start justify-between gap-4 px-4 py-5 sm:px-6 sm:py-6">
          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Görev Yönetimi</h1>
            <p className="mt-1 text-sm text-navy-200">
              Görevlerinizi tek yerden ekleyin, düzenleyin ve takip edin.
            </p>
          </div>
          <div className="flex min-w-0 flex-col items-end gap-2 sm:flex-row sm:items-center sm:gap-3">
            <span className="max-w-40 truncate text-sm text-navy-200 sm:max-w-64" title={userEmail}>
              {userEmail}
            </span>
            <LogoutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <StatsCards stats={isReady ? stats : null} />

        {notice && <AlertMessage message={notice} onDismiss={dismissNotice} />}

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)] lg:items-start">
          <section
            aria-labelledby="new-task-heading"
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 lg:sticky lg:top-6"
          >
            <h2 id="new-task-heading" className="mb-4 text-base font-semibold text-navy-900">
              Yeni görev
            </h2>
            <TaskForm mode="create" onSubmit={addTask} />
          </section>

          <section aria-labelledby="task-list-heading" className="min-w-0">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 id="task-list-heading" className="text-base font-semibold text-navy-900">
                Görevler
              </h2>
              <FilterTabs value={filter} stats={stats} onChange={setFilter} />
            </div>

            {renderTaskArea()}
          </section>
        </div>
      </main>

      {taskToDelete && (
        <ConfirmDialog
          title="Görevi sil"
          message={`“${taskToDelete.title}” görevi kalıcı olarak silinecek. Emin misiniz?`}
          confirmLabel="Sil"
          onConfirm={() => {
            void deleteTask(taskToDelete.id);
            setTaskToDelete(null);
          }}
          onCancel={() => setTaskToDelete(null)}
        />
      )}
    </div>
  );
}
