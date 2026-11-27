"use client";

import { useEffect } from "react";
import { resetDemo } from "@/lib/sync";

// Deja la demo vacía (borra pedidos y trazados guardados) y vuelve al login. Útil antes de ensayar o presentar.
export default function Reiniciar() {
  useEffect(() => {
    resetDemo();
    try {
      sessionStorage.clear();
    } catch {
      // nada que hacer
    }
    window.location.replace("/login");
  }, []);
  return <p style={{ padding: 24, fontFamily: "sans-serif" }}>Reiniciando la demo…</p>;
}
