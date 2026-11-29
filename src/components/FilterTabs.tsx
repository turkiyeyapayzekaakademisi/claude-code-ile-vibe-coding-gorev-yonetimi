import { FILTER_LABELS } from "@/lib/task-utils";
import { TASK_FILTERS, type TaskFilter, type TaskStats } from "@/lib/types";

interface FilterTabsProps {
  value: TaskFilter;
  stats: TaskStats;
  onChange: (filter: TaskFilter) => void;
}

const COUNT_KEY: Record<TaskFilter, keyof TaskStats> = {
  all: "total",
  pending: "pending",
  completed: "completed",
};

export default function FilterTabs({ value, stats, onChange }: FilterTabsProps) {
  return (
    <div
      role="group"
      aria-label="Görev filtresi"
      className="flex w-full rounded-lg bg-slate-100 p-1 sm:w-auto"
    >
      {TASK_FILTERS.map((filter) => {
        const active = filter === value;
        return (
          <button
            key={filter}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(filter)}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-600 sm:flex-none sm:px-3 ${
              active
                ? "bg-navy-800 text-white shadow-sm"
                : "text-slate-600 hover:bg-white hover:text-navy-900"
            }`}
          >
            {FILTER_LABELS[filter]}
            <span
              className={`rounded-full px-1.5 text-xs tabular-nums ${
                active ? "bg-white/20 text-white" : "bg-slate-200 text-slate-700"
              }`}
            >
              {stats[COUNT_KEY[filter]]}
            </span>
          </button>
        );
      })}
    </div>
  );
}
