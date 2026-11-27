import { OrderStatus, Platform } from "./types";

/**
 * Cada estado tiene un punto de color y un tono de texto. Sin fondos pastel:
 * el color se usa como señal, no como relleno.
 */
export const STATUS_META: Record<
  OrderStatus,
  { label: string; dot: string; text: string; tint: string }
> = {
  PENDING: { label: "Creado", dot: "#c08a2e", text: "#7a5512", tint: "#fbf4e6" },
  RECEIVED: { label: "Recepcionado", dot: "#4c7bb5", text: "#2f5586", tint: "#eef3f9" },
  IN_TRANSIT: { label: "En camino", dot: "#2f8577", text: "#1e5a50", tint: "#e9f4f1" },
  DELIVERED: { label: "Entregado", dot: "#3e8e5a", text: "#2a613d", tint: "#ebf5ee" },
  INCIDENT: { label: "No entregado", dot: "#c0503f", text: "#8d3729", tint: "#fbeeec" },
  CANCELLED: { label: "Cancelado", dot: "#8a93a1", text: "#4a5361", tint: "#f1f3f5" },
};

export const PLATFORM_LABEL: Record<Platform, string> = {
  MERCADOLIBRE: "MercadoLibre",
  WOOCOMMERCE: "WooCommerce",
  SHOPIFY: "Shopify",
  MANUAL: "Manual",
};

export const TRACKING_STEPS: OrderStatus[] = ["PENDING", "RECEIVED", "IN_TRANSIT", "DELIVERED"];

export const TRACKING_LABEL: Record<string, string> = {
  PENDING: "Pedido creado",
  RECEIVED: "Recepcionado por Moovex",
  IN_TRANSIT: "En camino",
  DELIVERED: "Entregado",
};
