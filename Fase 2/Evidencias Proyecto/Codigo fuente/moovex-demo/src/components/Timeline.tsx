import { OrderEvent } from "@/lib/types";
import { STATUS_META } from "@/lib/statusMeta";
import { formatDateTime } from "@/lib/utils";

export function Timeline({ events, showActor }: { events: OrderEvent[]; showActor?: boolean }) {
  const ordered = [...events].reverse();
  return (
    <ol className="relative">
      {ordered.map((event, idx) => {
        const meta = STATUS_META[event.status];
        const isLast = idx === ordered.length - 1;
        const isFirst = idx === 0;
        return (
          <li key={event.id} className="relative pb-6 pl-7 last:pb-0">
            {!isLast && (
              <span className="absolute left-[5px] top-4 h-full w-px bg-ink-100" aria-hidden />
            )}
            <span
              className="absolute left-0 top-[5px] h-[11px] w-[11px] rounded-full ring-4 ring-surface"
              style={{
                backgroundColor: isFirst ? meta.dot : "var(--surface)",
                boxShadow: isFirst ? "none" : `inset 0 0 0 2px ${meta.dot}`,
              }}
              aria-hidden
            />
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <p className="text-[13px] font-semibold text-ink-900">{meta.label}</p>
              <time className="font-mono text-xs text-ink-400">
                {formatDateTime(event.createdAt)}
              </time>
            </div>
            <p className="mt-0.5 text-[13px] text-ink-600">{event.note}</p>
            {showActor && <p className="mt-0.5 text-xs text-ink-400">Registró {event.createdBy}</p>}
          </li>
        );
      })}
    </ol>
  );
}
