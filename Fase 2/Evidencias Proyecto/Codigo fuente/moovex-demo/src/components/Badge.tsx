import { OrderStatus, Platform } from "@/lib/types";
import { PLATFORM_LABEL, STATUS_META } from "@/lib/statusMeta";

export function StatusBadge({ status }: { status: OrderStatus }) {
  const meta = STATUS_META[status];
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-ink-100 bg-ink-50 py-1 pl-1.5 pr-2 text-xs font-medium text-ink-700">
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: meta.dot }} />
      {meta.label}
    </span>
  );
}

export function PlatformBadge({ platform }: { platform: Platform }) {
  return <span className="text-xs text-ink-500">{PLATFORM_LABEL[platform]}</span>;
}

export function StoreBadge({ name }: { name: string }) {
  return (
    <span className="inline-flex items-center whitespace-nowrap rounded border border-ink-100 bg-surface px-2 py-1 text-xs font-medium text-ink-600">
      {name}
    </span>
  );
}

export function SubStoreBadge({ name }: { name: string }) {
  return (
    <span className="inline-flex items-center whitespace-nowrap rounded border border-dashed border-ink-200 px-2 py-1 text-xs text-ink-500">
      {name}
    </span>
  );
}

export function SeverityBadge({ severity }: { severity: "warning" | "critical" }) {
  const isCritical = severity === "critical";
  return (
    <span
      className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium"
      style={{ color: isCritical ? "#8d3729" : "#7a5512" }}
    >
      <span
        className="h-4 w-1 rounded-full"
        style={{ backgroundColor: isCritical ? "#c0503f" : "#c08a2e" }}
      />
      {isCritical ? "Crítica" : "Advertencia"}
    </span>
  );
}
