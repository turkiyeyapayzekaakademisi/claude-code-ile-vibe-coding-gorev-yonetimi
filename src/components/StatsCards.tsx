import type { TaskStats } from "@/lib/types";

interface StatsCardsProps {
  /** null while tasks are not loaded yet: shows a dash instead of a misleading 0. */
  stats: TaskStats | null;
}

export default function StatsCards({ stats }: StatsCardsProps) {
  const items = [
    { label: "Toplam", value: stats?.total ?? "–", accent: "border-navy-800" },
    { label: "Bekleyen", value: stats?.pending ?? "–", accent: "border-amber-500" },
    { label: "Tamamlanan", value: stats?.completed ?? "–", accent: "border-emerald-600" },
  ];

  return (
    <section aria-label="Görev özeti">
      <dl className="grid grid-cols-3 gap-2 sm:gap-4">
        {items.map((item) => (
          <div
            key={item.label}
            className={`rounded-xl border border-l-4 border-slate-200 bg-white px-3 py-3 shadow-sm sm:px-5 sm:py-4 ${item.accent}`}
          >
            <dt className="text-xs font-medium text-slate-500 sm:text-sm">{item.label}</dt>
            <dd className="mt-1 text-2xl font-bold text-navy-900 tabular-nums sm:text-3xl">
              {item.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
