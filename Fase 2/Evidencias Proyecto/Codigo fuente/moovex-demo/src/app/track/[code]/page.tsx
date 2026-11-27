"use client";

import { useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { useData } from "@/contexts/DataContext";
import { Order } from "@/lib/types";
import { formatDateTime } from "@/lib/utils";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui";
import { IconCamera, IconSearch } from "@/components/icons";
import { MiniMap } from "@/components/MiniMap";

const STEPS = [
  { key: "PENDING", label: "Pedido creado", hint: "La tienda generó el envío" },
  { key: "RECEIVED", label: "Recepcionado", hint: "El paquete llegó a la bodega de Moovex" },
  { key: "IN_TRANSIT", label: "En camino", hint: "Va en la ruta del día" },
  { key: "DELIVERED", label: "Entregado", hint: "Con registro de quien recibe" },
] as const;

const STATUS_TEXT: Record<string, string> = {
  PENDING: "Tu pedido fue creado",
  RECEIVED: "Tu pedido está en nuestra bodega",
  IN_TRANSIT: "Tu pedido va en camino",
  DELIVERED: "Tu pedido fue entregado",
  INCIDENT: "No pudimos completar la entrega",
  CANCELLED: "Este pedido fue cancelado",
};

function customerInitial(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length < 2) return name;
  return `${parts[0][0]}. ${parts[parts.length - 2]}`;
}

export default function TrackPage() {
  const params = useParams<{ code: string }>();
  const { orders } = useData();
  const [code, setCode] = useState(decodeURIComponent(params.code ?? ""));
  const [searched, setSearched] = useState(true);
  const [result, setResult] = useState<Order | undefined>(() =>
    findOrder(orders, decodeURIComponent(params.code ?? ""))
  );

  function findOrder(list: Order[], value: string): Order | undefined {
    const clean = value.trim().replace(/^#/, "").toLowerCase();
    if (!clean) return undefined;
    return list.find(
      (o) =>
        o.orderNumber.replace("#", "").toLowerCase() === clean ||
        o.qrCode.toLowerCase() === clean ||
        (o.externalId ?? "").toLowerCase() === clean
    );
  }

  function handleSearch() {
    setSearched(true);
    setResult(findOrder(orders, code));
  }

  const currentIndex = useMemo(() => {
    if (!result) return -1;
    switch (result.status) {
      case "PENDING":
        return 0;
      case "RECEIVED":
        return 1;
      case "IN_TRANSIT":
        return 2;
      case "DELIVERED":
      case "INCIDENT":
        return 3;
      default:
        return -1;
    }
  }, [result]);

  const failed = result?.status === "INCIDENT";

  return (
    <div className="min-h-[100dvh] bg-canvas">
      <header className="border-b border-ink-100 bg-surface">
        <div className="mx-auto flex h-16 max-w-[560px] items-center px-5">
          <Logo tone="dark" size={26} />
        </div>
      </header>

      <main className="mx-auto max-w-[560px] px-5 py-10">
        <h1 className="text-[24px] font-semibold leading-none tracking-tightest text-ink-900">
          Seguimiento de tu pedido
        </h1>
        <p className="mt-2.5 text-sm text-ink-500">
          Ingresa el número que te entregó la tienda para ver en qué etapa va.
        </p>

        <div className="mt-6 flex gap-2">
          <div className="flex flex-1 items-center gap-2 rounded-md border border-ink-200 bg-surface px-3 py-2.5 transition-colors focus-within:border-ink-900">
            <IconSearch size={17} className="shrink-0 text-ink-400" />
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              placeholder="Ej: 958537"
              aria-label="Código de seguimiento"
              className="w-full bg-transparent font-mono text-sm text-ink-900 outline-none placeholder:font-sans placeholder:text-ink-400"
            />
          </div>
          <Button variant="primary" onClick={handleSearch} className="px-5">
            Buscar
          </Button>
        </div>

        {searched && !result && (
          <div className="mt-8 animate-fade-in rounded-xl border border-ink-100 bg-surface px-6 py-10 text-center">
            <p className="text-[15px] font-medium text-ink-900">
              No encontramos un pedido con ese código
            </p>
            <p className="mx-auto mt-2 max-w-[38ch] text-sm text-ink-500">
              Revisa que esté completo. Si lo copiaste de un correo, puede incluir espacios al
              inicio.
            </p>
          </div>
        )}

        {result && (
          <div className="mt-8 animate-fade-in space-y-4">
            <section className="rounded-xl border border-ink-100 bg-surface px-6 py-6">
              <span className="font-mono text-xs text-ink-400">{result.orderNumber}</span>
              <p
                className="mt-2 text-[22px] font-semibold leading-tight tracking-tightest"
                style={{ color: failed ? "#8d3729" : "var(--ink-900)" }}
              >
                {STATUS_TEXT[result.status]}
              </p>
              <p className="mt-1.5 text-sm text-ink-500">Destino: {result.addressComuna}</p>
            </section>

            {result.status !== "CANCELLED" && (
              <section className="rounded-xl border border-ink-100 bg-surface px-6 py-6">
                <ol className="relative">
                  {STEPS.map((step, idx) => {
                    const done = idx < currentIndex;
                    const current = idx === currentIndex;
                    const isFailedFinal = current && idx === 3 && failed;
                    const reached = done || current;
                    const color = isFailedFinal
                      ? "#c0503f"
                      : reached
                        ? "var(--ink-900)"
                        : "var(--ink-200)";
                    return (
                      <li key={step.key} className="relative pb-7 pl-8 last:pb-0">
                        {idx < STEPS.length - 1 && (
                          <span
                            className="absolute left-[5px] top-4 h-full w-px"
                            style={{
                              backgroundColor: done ? "var(--ink-900)" : "var(--ink-100)",
                            }}
                          />
                        )}
                        <span
                          className="absolute left-0 top-[5px] h-[11px] w-[11px] rounded-full ring-4 ring-surface"
                          style={{
                            backgroundColor: reached ? color : "var(--surface)",
                            boxShadow: reached ? "none" : "inset 0 0 0 2px var(--ink-200)",
                          }}
                        />
                        <p
                          className="text-sm font-medium"
                          style={{ color: reached ? "var(--ink-900)" : "var(--ink-400)" }}
                        >
                          {isFailedFinal ? "Entrega no completada" : step.label}
                        </p>
                        {reached && (
                          <p className="mt-0.5 text-[13px] text-ink-500">
                            {isFailedFinal
                              ? (result.incidentReason ?? "Vamos a reprogramar el envío")
                              : step.hint}
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </section>
            )}

            {(result.status === "IN_TRANSIT" || result.status === "RECEIVED") && (
              <section className="overflow-hidden rounded-xl border border-ink-100 bg-surface p-3">
                <MiniMap order={result} className="relative h-44 overflow-hidden rounded-lg bg-ink-950" />
              </section>
            )}

            {result.status === "DELIVERED" && result.evidence && (
              <section className="rounded-xl border border-ink-100 bg-surface px-6 py-6">
                <p className="text-sm text-ink-600">
                  Recibió{" "}
                  <span className="font-medium text-ink-900">
                    {customerInitial(result.evidence.receptorName)}
                  </span>
                </p>
                <div className="mt-4 flex h-28 flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-ink-200 bg-ink-50 text-ink-400">
                  <IconCamera size={20} />
                  <span className="text-xs">Foto de la entrega</span>
                </div>
                {result.deliveredAt && (
                  <p className="mt-3 font-mono text-xs text-ink-400">
                    {formatDateTime(result.deliveredAt)}
                  </p>
                )}
              </section>
            )}
          </div>
        )}

        <p className="mt-10 text-xs leading-relaxed text-ink-400">
          ¿Algo no calza? Escríbele a la tienda donde compraste: ellos pueden reprogramar o corregir
          la dirección.
        </p>
      </main>
    </div>
  );
}
