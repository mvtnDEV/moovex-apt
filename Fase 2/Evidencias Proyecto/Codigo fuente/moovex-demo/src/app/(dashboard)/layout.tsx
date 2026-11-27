"use client";

import Link from "next/link";
import { ReactNode, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useData } from "@/contexts/DataContext";
import { Sidebar } from "@/components/Sidebar";
import { CommandPalette } from "@/components/CommandPalette";
import { LogoMark } from "@/components/Logo";
import { IconBell, IconClose, IconMenu, IconSearch } from "@/components/icons";
import { formatLongDate } from "@/lib/utils";

const SECTION_LABEL: { match: string; label: string }[] = [
  { match: "/torre", label: "Inicio" },
  { match: "/recepciones", label: "Recepciones" },
  { match: "/pedidos", label: "Pedidos" },
  { match: "/rutas", label: "Rutas" },
  { match: "/alertas", label: "Alertas" },
  { match: "/clientes", label: "Clientes" },
  { match: "/metricas", label: "Métricas" },
  { match: "/facturacion", label: "Facturación" },
];

function Clock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000 * 15);
    return () => clearInterval(id);
  }, []);
  if (!now) return <span className="tnum text-[13px] text-ink-400">--:--</span>;
  return (
    <span className="tnum whitespace-nowrap font-mono text-[13px] text-ink-500">
      {now.toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit" })}
    </span>
  );
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const { currentUser, ready } = useAuth();
  const { alerts, orders } = useData();
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    if (ready && !currentUser) router.replace("/login");
  }, [currentUser, ready, router]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setDrawerOpen(false);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!currentUser) return null;

  const isAdmin = currentUser.role === "SUPER_ADMIN";
  const section = SECTION_LABEL.find((s) => pathname.startsWith(s.match))?.label ?? "Panel";
  const activeAlerts = alerts.filter((a) => !a.resolved).length;

  return (
    <div className="flex min-h-screen bg-ink-950">
      <aside className="sticky top-0 hidden h-screen shrink-0 md:block">
        <Sidebar />
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div
            className="absolute inset-0 bg-ink-950/50 backdrop-blur-[2px]"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="relative z-50 h-full w-[248px] animate-fade-in">
            <Sidebar onNavigate={() => setDrawerOpen(false)} />
            <button
              onClick={() => setDrawerOpen(false)}
              className="absolute -right-11 top-4 rounded-md p-2 text-white/70 hover:text-white"
              aria-label="Cerrar menú"
            >
              <IconClose size={20} />
            </button>
          </div>
        </div>
      )}

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />

      {/* La hoja clara flota sobre el marco oscuro, como el panel del login. */}
      <div className="flex min-w-0 flex-1 flex-col bg-canvas md:my-2 md:mr-2 md:overflow-hidden md:rounded-[18px]">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-ink-100 bg-surface/90 px-4 backdrop-blur md:px-7">
          <button
            onClick={() => setDrawerOpen(true)}
            className="rounded-md p-1.5 text-ink-600 hover:bg-ink-50 md:hidden"
            aria-label="Abrir menú"
          >
            <IconMenu size={20} />
          </button>
          <span className="md:hidden">
            <LogoMark size={26} />
          </span>

          <div className="hidden min-w-0 items-baseline gap-3 md:flex">
            <span className="whitespace-nowrap text-[13px] font-semibold text-ink-900">{section}</span>
            <span className="hidden whitespace-nowrap text-[13px] text-ink-400 xl:inline">{formatLongDate()}</span>
            <Clock />
          </div>

          <button
            onClick={() => setPaletteOpen(true)}
            className="ml-auto flex w-full max-w-[300px] items-center gap-2.5 rounded-lg border border-ink-200 bg-canvas px-3 py-1.5 text-left text-[13px] text-ink-400 transition-colors hover:border-ink-300 md:ml-auto"
          >
            <IconSearch size={15} />
            <span className="flex-1 truncate">Buscar pedido o sección</span>
            <kbd className="hidden rounded border border-ink-200 bg-surface px-1.5 font-mono text-[10px] text-ink-400 sm:block">
              Ctrl K
            </kbd>
          </button>

          {isAdmin && (
            <Link
              href="/alertas"
              className="relative rounded-lg border border-ink-200 p-2 text-ink-600 transition-colors hover:border-ink-300 hover:text-ink-900"
              aria-label={`${activeAlerts} alertas activas`}
            >
              <IconBell size={17} />
              {activeAlerts > 0 && (
                <span className="tnum absolute -right-1.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-state-incident px-1 text-[10px] font-semibold text-white">
                  {activeAlerts}
                </span>
              )}
            </Link>
          )}
        </header>

        <main id="contenido" className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-7 md:px-8 md:py-8">
          <div key={pathname} className="animate-fade-in">
            {orders.length === 0 && !pathname.startsWith("/recepciones") && (
              <p className="mb-5 rounded-lg border border-ink-100 bg-surface px-4 py-3 text-[13px] text-ink-600">
                Aún no hay pedidos. <Link href="/recepciones" className="font-medium text-ink-900 underline">Crea el primero o importa un CSV desde Recepciones.</Link>
              </p>
            )}
            {children}
          </div>
        </main>

        <footer className="mx-auto w-full max-w-[1440px] px-4 pb-6 pt-2 md:px-8">
          <p className="border-t border-ink-100 pt-4 text-xs text-ink-400">
            Moovex · Última milla Región Metropolitana · Ambiente de demostración, los datos no son
            reales.
          </p>
        </footer>
      </div>
    </div>
  );
}
