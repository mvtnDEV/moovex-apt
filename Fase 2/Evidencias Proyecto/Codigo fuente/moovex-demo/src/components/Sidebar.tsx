"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useData } from "@/contexts/DataContext";
import { initials } from "@/lib/utils";
import { LogoMark, Wordmark } from "./Logo";
import { IconBars, IconInbox, IconLogout, IconMap, IconPulse, IconReceipt, IconRoute, IconStore } from "./icons";

interface NavItem {
  href: string;
  label: string;
  icon: (p: { size?: number }) => JSX.Element;
  superAdminOnly?: boolean;
  badge?: number;
  badgeTone?: "neutral" | "alert";
}

interface NavGroup {
  caption: string;
  items: NavItem[];
}

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const { currentUser, logout } = useAuth();
  const { orders, alerts } = useData();

  if (!currentUser) return null;

  const visibleOrders =
    currentUser.role === "SUPER_ADMIN"
      ? orders
      : orders.filter((o) => o.storeId === currentUser.storeId);

  const openCount = visibleOrders.filter(
    (o) => o.status === "PENDING" || o.status === "IN_TRANSIT"
  ).length;
  const activeAlerts = alerts.filter((a) => !a.resolved).length;

  const groups: NavGroup[] = [
    {
      caption: "Operación",
      items: [
        { href: "/torre", label: "Inicio", icon: IconMap, superAdminOnly: true },
        { href: "/recepciones", label: "Recepciones", icon: IconInbox },
        { href: "/pedidos", label: "Pedidos", icon: IconReceipt, badge: openCount },
        { href: "/rutas", label: "Rutas", icon: IconRoute, superAdminOnly: true },
        {
          href: "/alertas",
          label: "Alertas",
          icon: IconPulse,
          superAdminOnly: true,
          badge: activeAlerts,
          badgeTone: "alert",
        },
      ],
    },
    {
      caption: "Clientes",
      items: [
        { href: "/clientes", label: "Clientes", icon: IconStore, superAdminOnly: true },
        { href: "/facturacion", label: "Facturación", icon: IconReceipt, superAdminOnly: true },
      ],
    },
    {
      caption: "Análisis",
      items: [{ href: "/metricas", label: "Métricas", icon: IconBars, superAdminOnly: true }],
    },
  ];

  function handleLogout() {
    logout();
    router.push("/login");
  }

  return (
    <div className="grain relative flex h-full w-[220px] flex-col xl:w-[248px] overflow-hidden bg-ink-950 on-ink">
      <div className="flex items-center gap-2.5 px-5 pb-5 pt-6">
        <LogoMark size={30} />
        <div className="leading-none">
          <Wordmark />
          <p className="mt-1 text-[10px] font-medium uppercase tracking-[0.18em] text-ink-500">
            Operación
          </p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-4">
        {groups.map((group) => {
          const items = group.items.filter(
            (item) => !item.superAdminOnly || currentUser.role === "SUPER_ADMIN"
          );
          if (items.length === 0) return null;
          return (
            <div key={group.caption} className="mb-5">
              <p className="px-3 pb-2 text-[10px] font-medium uppercase tracking-[0.16em] text-ink-600">
                {group.caption}
              </p>
              <ul className="space-y-0.5">
                {items.map((item) => {
                  const active =
                    pathname === item.href || pathname.startsWith(item.href + "/");
                  const Icon = item.icon;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={onNavigate}
                        aria-current={active ? "page" : undefined}
                        className={`relative flex items-center justify-between rounded-md py-2 pl-3 pr-2.5 text-sm transition-colors duration-200 ${
                          active
                            ? "bg-white/[0.07] font-medium text-white"
                            : "text-ink-400 hover:bg-white/[0.04] hover:text-ink-200"
                        }`}
                      >
                        {active && (
                          <span className="absolute -left-3 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r bg-accent" />
                        )}
                        <span className="flex items-center gap-2.5">
                          <Icon size={17} />
                          {item.label}
                        </span>
                        {!!item.badge && (
                          <span
                            className="tnum rounded px-1.5 py-0.5 text-[11px] font-medium"
                            style={
                              item.badgeTone === "alert"
                                ? { background: "#c0503f", color: "#fff" }
                                : { background: "rgba(255,255,255,0.09)", color: "#b6bdc7" }
                            }
                          >
                            {item.badge}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className="mx-3 mb-3 rounded-xl border border-white/[0.07] bg-white/[0.03] p-3.5">
        <div className="flex items-center justify-between">
          <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-ink-500">Turno</p>
          <span className="flex items-center gap-1.5 text-[11px] text-ink-400">
            <span className="live-dot h-1.5 w-1.5 rounded-full bg-accent" />
            Operativo
          </span>
        </div>
        <p className="tnum mt-2 text-[22px] font-semibold leading-none tracking-tightest text-white">
          {openCount}
          <span className="ml-1.5 text-xs font-normal text-ink-500">pedidos abiertos</span>
        </p>
        <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/[0.08]">
          <div
            className="h-1 rounded-full bg-accent transition-all duration-700"
            style={{
              width: `${Math.round(
                (visibleOrders.filter((o) => o.status === "DELIVERED").length /
                  Math.max(1, visibleOrders.length)) *
                  100
              )}%`,
            }}
          />
        </div>
        <p className="mt-1.5 text-[11px] text-ink-500">avance de entregas</p>
      </div>

      <div className="border-t border-white/[0.07] px-4 py-4">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/[0.07] text-xs font-semibold text-accent">
            {initials(currentUser.name)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium text-white">{currentUser.name}</p>
            <p className="text-[11px] text-ink-500">
              {currentUser.role === "SUPER_ADMIN" ? "Coordinación Moovex" : "Cuenta de tienda"}
            </p>
          </div>
          <button
            onClick={handleLogout}
            className="rounded-md p-1.5 text-ink-500 transition-colors hover:bg-white/[0.06] hover:text-white"
            title="Cerrar sesión"
            aria-label="Cerrar sesión"
          >
            <IconLogout size={17} />
          </button>
        </div>
      </div>
    </div>
  );
}
