interface KeywordBadgesProps {
  title: string;
  items: string[];
  tone?: "blue" | "green" | "amber";
}

export function KeywordBadges({ title, items, tone = "blue" }: KeywordBadgesProps) {
  const badgeClasses =
    tone === "green"
      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
      : tone === "amber"
        ? "border-amber-200 bg-amber-50 text-amber-700"
        : "border-blue-200 bg-blue-50 text-blue-700";

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">{title}</h3>
      <div className="mt-4 flex flex-wrap gap-2">
        {items.length > 0 ? (
          items.map((item) => (
            <span
              key={`${title}-${item}`}
              className={`rounded-full border px-3 py-1 text-sm font-medium ${badgeClasses}`}
            >
              {item}
            </span>
          ))
        ) : (
          <p className="text-sm text-slate-500">No items yet.</p>
        )}
      </div>
    </div>
  );
}
