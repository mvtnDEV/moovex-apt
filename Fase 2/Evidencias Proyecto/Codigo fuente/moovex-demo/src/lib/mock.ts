import type { Store, User } from "./types";

export const STORES: Store[] = [
  {
    id: "aurora",
    name: "Tienda Aurora",
    platforms: ["MERCADOLIBRE", "WOOCOMMERCE"],
    pickupAddress: "Av. Providencia 1650, Providencia",
    active: true,
  },
  {
    id: "central",
    name: "Distribuidora Central",
    platforms: ["MERCADOLIBRE"],
    pickupAddress: "Av. Matta 620, Santiago",
    active: true,
  },
  {
    id: "bodega-express",
    name: "Bodega Express",
    platforms: ["WOOCOMMERCE"],
    pickupAddress: "Camino Lo Espejo 1780, Maipú",
    active: true,
  },
  {
    id: "multiventas",
    name: "MultiVentas Online",
    platforms: ["SHOPIFY"],
    pickupAddress: "Av. Kennedy 5413, Las Condes",
    active: true,
  },
  {
    id: "despachos-rapidos",
    name: "Despachos Rápidos",
    platforms: ["MANUAL"],
    pickupAddress: "Av. Vicuña Mackenna 3900, Ñuñoa",
    active: true,
  },
  {
    id: "punto-entrega-sur",
    name: "Punto Entrega Sur",
    platforms: ["MANUAL"],
    pickupAddress: "Av. Concha y Toro 2100, Puente Alto",
    active: true,
  },
];

export const USERS: User[] = [
  { id: "u-admin", email: "admin@moovex.cl", password: "admin123", name: "Martin Lagos", role: "SUPER_ADMIN" },
  { id: "u-aurora", email: "tienda@aurora.cl", password: "tienda123", name: "Carlos Mendoza", role: "STORE_ADMIN", storeId: "aurora" },
  { id: "u-central", email: "tienda@central.cl", password: "tienda123", name: "Ana Reyes", role: "STORE_ADMIN", storeId: "central" },
];
