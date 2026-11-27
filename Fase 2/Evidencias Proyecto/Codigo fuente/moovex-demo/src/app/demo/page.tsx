"use client";

import { useEffect, useMemo, useState } from "react";
import { resetDemo } from "@/lib/sync";
import { useData } from "@/contexts/DataContext";

// Modo presentación: el panel y la app móvil lado a lado, conectados por el mismo
// registro de acciones (ver src/lib/sync.ts). Lo que se hace en la app se ve en el panel.

const PHONE_W = 390;
const PHONE_H = 844;
const BAR_H = 56;

export default function DemoPage() {
  const [ready, setReady] = useState(false);
  const [round] = useState(0);
  const [scale, setScale] = useState(0.8);

  // Pedido para abrir el seguimiento público: el primero que aún no se recepciona (o el más reciente)
  const { orders } = useData();
  const ejemplo = useMemo(() => orders.find((o) => o.status === "PENDING") ?? orders[0], [orders]);

  useEffect(() => {
    // El panel entra ya como administrador, sin pasar por el login
    try {
      window.sessionStorage.setItem("moovex-demo-session", "u-admin");
    } catch {}
    setReady(true);
    function fit() {
      setScale(Math.min(1, (window.innerHeight - BAR_H - 32) / PHONE_H));
    }
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  function reiniciar() {
    if (!window.confirm("¿Reiniciar la demo? Se borran todos los pedidos y el sistema queda vacío.")) return;
    resetDemo();
    window.location.reload();
  }

  const btn: React.CSSProperties = {
    background: "#18222f",
    color: "#e6edf5",
    border: "1px solid #2a3646",
    borderRadius: 8,
    padding: "7px 12px",
    fontSize: 13,
    fontWeight: 500,
    cursor: "pointer",
    textDecoration: "none",
    whiteSpace: "nowrap",
  };

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column", background: "#080c14", color: "#e6edf5" }}>
      <header
        style={{
          height: BAR_H,
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "0 16px",
          borderBottom: "1px solid #18222f",
          flexShrink: 0,
        }}
      >
        <strong style={{ fontSize: 15, letterSpacing: "-0.01em" }}>Moovex · Demo</strong>
        <span style={{ fontSize: 12, color: "#8a99ad" }}>
          Panel a la izquierda · app móvil a la derecha: lo que haces en la app aparece en el panel
        </span>
        <span style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
          {ejemplo && (
            <a href={`/track/${encodeURIComponent(ejemplo.orderNumber.replace("#", ""))}`} target="_blank" rel="noreferrer" style={btn}>
              Seguimiento público {ejemplo.orderNumber}
            </a>
          )}
          <a href="/app" target="_blank" rel="noreferrer" style={btn}>
            App sola
          </a>
          <button onClick={reiniciar} style={{ ...btn, background: "#a3e635", color: "#0b1204", borderColor: "#a3e635" }}>
            Reiniciar demo
          </button>
        </span>
      </header>

      {ready && (
        <main style={{ flex: 1, display: "flex", gap: 16, padding: 16, minHeight: 0 }}>
          <iframe
            key={`panel-${round}`}
            src="/torre"
            title="Panel Moovex"
            style={{ flex: 1, minWidth: 0, border: "1px solid #18222f", borderRadius: 12, background: "#fff" }}
          />
          <div style={{ width: PHONE_W * scale, height: PHONE_H * scale, flexShrink: 0 }}>
            <div
              style={{
                width: PHONE_W,
                height: PHONE_H,
                transform: `scale(${scale})`,
                transformOrigin: "top left",
                borderRadius: 44,
                border: "10px solid #1b2430",
                boxShadow: "0 0 0 1px #2a3646, 0 20px 50px rgba(0,0,0,.5)",
                overflow: "hidden",
                background: "#080c14",
                boxSizing: "border-box",
              }}
            >
              <iframe
                key={`app-${round}`}
                src="/app"
                title="App Moovex"
                style={{ width: "100%", height: "100%", border: 0, background: "#080c14" }}
              />
            </div>
          </div>
        </main>
      )}
    </div>
  );
}
