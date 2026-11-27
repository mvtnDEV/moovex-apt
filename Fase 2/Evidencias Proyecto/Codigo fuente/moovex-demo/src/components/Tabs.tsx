"use client";

export interface TabItem {
  key: string;
  label: string;
  count?: number;
}

/** Pestañas con subrayado; cada una puede mostrar un contador. */
export function Tabs({ tabs, value, onChange }: { tabs: TabItem[]; value: string; onChange: (key: string) => void }) {
  return (
    <div role="tablist" className="scroll-slim flex gap-1 overflow-x-auto border-b border-ink-100">
      {tabs.map((t) => {
        const active = t.key === value;
        return (
          <button
            key={t.key}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(t.key)}
            className={`relative flex items-center gap-2 whitespace-nowrap px-4 py-2.5 text-[13px] font-medium transition-colors ${
              active ? "text-ink-900" : "text-ink-500 hover:text-ink-800"
            }`}
          >
            {t.label}
            {t.count !== undefined && (
              <span className={`tnum rounded-full px-1.5 text-[11px] ${active ? "bg-ink-900 text-white" : "bg-ink-100 text-ink-500"}`}>{t.count}</span>
            )}
            {active && <span className="absolute inset-x-2 -bottom-px h-[2px] rounded bg-accent-strong" />}
          </button>
        );
      })}
    </div>
  );
}
