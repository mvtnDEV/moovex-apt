"use client";

import { useMemo, useRef, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useData } from "@/contexts/DataContext";
import { Modal } from "@/components/Modal";
import { Tabs } from "@/components/Tabs";
import { Button, Field } from "@/components/ui";
import { COMUNA_LATLNG } from "@/lib/geo";
import { buildOrder, CSV_EJEMPLO, decodificarCsv, normalizarComuna, parseCsv, type ResultadoCsv } from "@/lib/nuevoPedido";

const INPUT = "w-full rounded-md border border-ink-200 bg-surface px-3 py-2 text-sm text-ink-900 outline-none focus:border-ink-400";
const COMUNAS = Object.keys(COMUNA_LATLNG).sort((a, b) => a.localeCompare(b, "es"));

function descargarEjemplo() {
  const blob = new Blob(["﻿" + CSV_EJEMPLO], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "pedidos-ejemplo.csv";
  a.click();
  URL.revokeObjectURL(url);
}

/** Ventana para ingresar pedidos: uno a uno o importando un CSV. Los pedidos quedan PENDING y viajan a la app por el registro compartido. */
export function NuevoPedido({ onClose }: { onClose: () => void }) {
  const { stores, createOrders } = useData();
  const { currentUser } = useAuth();
  const fijo = currentUser?.role === "STORE_ADMIN" ? currentUser.storeId : undefined;
  const tiendas = useMemo(() => stores.filter((s) => s.active && (!fijo || s.id === fijo)), [stores, fijo]);

  const [tab, setTab] = useState<"uno" | "csv">("uno");
  const [storeId, setStoreId] = useState(fijo ?? tiendas[0]?.id ?? "");
  const [msg, setMsg] = useState<{ ok: boolean; texto: string } | null>(null);

  // Un pedido
  const [f, setF] = useState({ customerName: "", customerPhone: "", customerEmail: "", addressStreet: "", addressComuna: "", addressNotes: "", packageCount: "1", externalId: "" });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((p) => ({ ...p, [k]: e.target.value }));

  function guardarUno(e: React.FormEvent) {
    e.preventDefault();
    const comuna = normalizarComuna(f.addressComuna);
    const bultos = Number(f.packageCount);
    if (!storeId) return setMsg({ ok: false, texto: "Elige la tienda." });
    if (!f.customerName.trim() || !f.addressStreet.trim()) return setMsg({ ok: false, texto: "Faltan el cliente o la dirección." });
    if (!comuna) return setMsg({ ok: false, texto: "Elige una comuna de la lista." });
    if (!Number.isInteger(bultos) || bultos < 1) return setMsg({ ok: false, texto: "Los bultos deben ser un número entero desde 1." });
    const orden = buildOrder({ ...f, customerName: f.customerName.trim(), addressStreet: f.addressStreet.trim(), addressComuna: comuna, packageCount: bultos, storeId }, new Date(), 0);
    const n = createOrders([orden], "Panel");
    if (n === 0) return setMsg({ ok: false, texto: "Ya existe un pedido con esa referencia en esta tienda." });
    setMsg({ ok: true, texto: `Pedido ${orden.orderNumber} creado.` });
    setF({ customerName: "", customerPhone: "", customerEmail: "", addressStreet: "", addressComuna: "", addressNotes: "", packageCount: "1", externalId: "" });
  }

  // CSV
  const [csv, setCsv] = useState<ResultadoCsv | null>(null);
  const [nombre, setNombre] = useState("");
  const archivo = useRef<HTMLInputElement>(null);

  async function leer(file: File | undefined) {
    if (!file) return;
    setMsg(null);
    setNombre(file.name);
    setCsv(parseCsv(decodificarCsv(await file.arrayBuffer()), storeId, new Date()));
  }

  function confirmar() {
    if (!csv || csv.accepted.length === 0) return;
    const n = createOrders(csv.accepted, "Panel");
    const repetidos = csv.accepted.length - n;
    setMsg({ ok: true, texto: `${n} pedidos importados${repetidos ? ` (${repetidos} ya existían y se omitieron)` : ""}.` });
    setCsv(null);
    setNombre("");
    if (archivo.current) archivo.current.value = "";
  }

  return (
    <Modal title="Nuevo pedido" description="Ingresa un pedido o importa varios desde un archivo CSV." onClose={onClose}>
      <div className="space-y-4">
        <Tabs
          tabs={[
            { key: "uno", label: "Un pedido" },
            { key: "csv", label: "Importar CSV" },
          ]}
          value={tab}
          onChange={(k) => {
            setTab(k as "uno" | "csv");
            setMsg(null);
          }}
        />

        {!fijo && (
          <Field label="Tienda" htmlFor="np-tienda" required>
            <select id="np-tienda" className={INPUT} value={storeId} onChange={(e) => { setStoreId(e.target.value); setCsv(null); }}>
              {tiendas.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </Field>
        )}

        {tab === "uno" ? (
          <form onSubmit={guardarUno} className="space-y-3">
            <Field label="Cliente" htmlFor="np-cliente" required>
              <input id="np-cliente" className={INPUT} value={f.customerName} onChange={set("customerName")} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Teléfono" htmlFor="np-tel">
                <input id="np-tel" className={INPUT} value={f.customerPhone} onChange={set("customerPhone")} placeholder="+569…" />
              </Field>
              <Field label="Correo" htmlFor="np-mail">
                <input id="np-mail" type="email" className={INPUT} value={f.customerEmail} onChange={set("customerEmail")} />
              </Field>
            </div>
            <Field label="Dirección" htmlFor="np-dir" required>
              <input id="np-dir" className={INPUT} value={f.addressStreet} onChange={set("addressStreet")} />
            </Field>
            <div className="grid grid-cols-[1fr_90px] gap-3">
              <Field label="Comuna" htmlFor="np-comuna" required>
                <input id="np-comuna" list="np-comunas" className={INPUT} value={f.addressComuna} onChange={set("addressComuna")} />
                <datalist id="np-comunas">
                  {COMUNAS.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </Field>
              <Field label="Bultos" htmlFor="np-bultos" required>
                <input id="np-bultos" type="number" min={1} className={INPUT} value={f.packageCount} onChange={set("packageCount")} />
              </Field>
            </div>
            <Field label="Referencia del cliente" htmlFor="np-ref" hint="Opcional. Evita duplicar el mismo pedido.">
              <input id="np-ref" className={INPUT} value={f.externalId} onChange={set("externalId")} />
            </Field>
            <Field label="Notas de entrega" htmlFor="np-notas">
              <input id="np-notas" className={INPUT} value={f.addressNotes} onChange={set("addressNotes")} placeholder="Depto, conserje, horario…" />
            </Field>
            <div className="flex justify-end gap-2 pt-1">
              <Button type="button" onClick={onClose}>Cerrar</Button>
              <Button type="submit" variant="primary">Crear pedido</Button>
            </div>
          </form>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-ink-500">
              Columnas: cliente, telefono, email, direccion, comuna, bultos, referencia. Acepta coma o punto y coma.{" "}
              <button type="button" onClick={descargarEjemplo} className="font-medium text-ink-900 underline">Descargar CSV de ejemplo</button>
            </p>
            <input ref={archivo} type="file" accept=".csv,text/csv" onChange={(e) => leer(e.target.files?.[0])} className="block w-full text-sm text-ink-700" />
            {csv && (
              <div className="space-y-2 rounded-md border border-ink-100 p-3 text-[13px]">
                <p className="font-medium text-ink-900">
                  {nombre}: {csv.accepted.length} aceptadas · {csv.rejected.length} rechazadas
                </p>
                {csv.rejected.length > 0 && (
                  <ul className="max-h-32 space-y-0.5 overflow-y-auto text-xs text-[#8d3729]">
                    {csv.rejected.map((r) => (
                      <li key={r.fila}>Fila {r.fila}: {r.motivo}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
            <div className="flex justify-end gap-2 pt-1">
              <Button type="button" onClick={onClose}>Cerrar</Button>
              <Button type="button" variant="primary" disabled={!csv || csv.accepted.length === 0} onClick={confirmar}>
                Confirmar importación
              </Button>
            </div>
          </div>
        )}

        {msg && <p role="status" className={`text-[13px] font-medium ${msg.ok ? "text-[#3e8e5a]" : "text-[#8d3729]"}`}>{msg.texto}</p>}
      </div>
    </Modal>
  );
}
