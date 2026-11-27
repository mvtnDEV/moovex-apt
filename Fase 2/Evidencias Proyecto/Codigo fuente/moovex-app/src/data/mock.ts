// Copiado de moovex-demo/src/lib/mock.ts (mantener en sync con el panel).
import { Alert, Order, OrderEvent, OrderStatus, Platform, Store, User } from "./types";
import {
  chance,
  cuid,
  daysAgoDate,
  generateRut,
  hoursAgo,
  pick,
  pickWeighted,
  randomExternalId,
  randomInt,
  randomOrderNumber,
  randomPhone,
  randomQrCode,
  randomString,
  seedRng,
} from "./utils";

const ALNUM = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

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

const NOMBRES = [
  "Pedro", "María Fernanda", "Catalina Alejandra", "Juan Carlos", "Francisca Belén",
  "Roberto Andrés", "Camila Ignacia", "Diego Alonso", "Valentina Paz", "Matías Sebastián",
  "Antonia Isidora", "Cristóbal Andrés", "Javiera Constanza", "Nicolás Ignacio", "Fernanda Trinidad",
  "Sebastián Eduardo", "Daniela Alejandra", "Felipe Andrés", "Constanza Javiera", "Tomás Ignacio",
  "Gabriela Soledad", "Andrés Felipe", "Josefa Antonia", "Ignacio Matías", "Rocío Belén",
  "Álvaro Nicolás", "Carolina Andrea", "Cristian Eduardo", "Paula Andrea", "Sebastián Ignacio",
];

const APELLIDOS = [
  "González", "Muñoz", "López", "Soto", "Rojas", "Díaz", "Morales", "Sepúlveda", "Torres", "Araya",
  "Vargas", "Contreras", "Fernández", "Silva", "Castro", "Reyes", "Gutiérrez", "Herrera", "Rodríguez",
  "Pizarro", "Fuentes", "Carrasco", "Espinoza", "Bravo", "Tapia", "Cortés", "Vera", "Guzmán", "Flores", "Vásquez",
];

const CALLES = [
  "Av. Providencia", "Los Militares", "Gran Avenida José Miguel Carrera", "Walker Martínez",
  "Av. Irarrázaval", "Eliodoro Yáñez", "Simón Bolívar", "Av. Grecia", "Av. Vicuña Mackenna",
  "Av. Apoquindo", "Av. Pedro de Valdivia", "Av. Departamental", "Santa Rosa", "Av. Matta",
  "Av. Recoleta", "Av. Independencia", "Av. Américo Vespucio", "Av. Las Condes", "Av. Ossa",
  "Camino Lo Espejo", "Av. Vicente Pérez Rosales", "Av. Colón", "Av. Ecuador", "Av. Portugal",
  "Padre Hurtado", "Av. Tobalaba", "Camino a Melipilla", "Av. San Pablo", "Av. Larraín", "Av. Sporting",
];

const COMUNAS = [
  "Providencia", "Las Condes", "Ñuñoa", "Santiago", "Maipú", "La Florida", "Puente Alto",
  "San Bernardo", "Peñalolén", "La Reina", "Vitacura", "Lo Barnechea", "Macul", "San Miguel",
  "Recoleta", "Independencia", "Quilicura", "Huechuraba", "Renca", "Colina", "Estación Central",
  "Pedro Aguirre Cerda", "La Cisterna", "El Bosque", "La Granja", "La Pintana", "Pudahuel",
  "Quinta Normal", "Cerrillos", "Conchalí",
];

const INCIDENT_REASONS = [
  "Dirección no encontrada",
  "Destinatario ausente",
  "Rechazado por cliente",
  "Dirección incorrecta",
  "Local cerrado",
];

const EVIDENCE_NOTES = [
  "Entregado en portería",
  "Dejado con conserje",
  "Recibido conforme",
  "Entregado en recepción del edificio",
  undefined,
  undefined,
];

function randomFullName(): string {
  const a1 = pick(APELLIDOS);
  let a2 = pick(APELLIDOS);
  while (a2 === a1) a2 = pick(APELLIDOS);
  return `${pick(NOMBRES)} ${a1} ${a2}`;
}

function randomAddress(): { street: string; comuna: string } {
  const calle = pick(CALLES);
  const numero = randomInt(100, 9900);
  let street = `${calle} ${numero}`;
  const r = randomInt(0, 99);
  if (r < 20) street += `, depto ${randomInt(101, 1204)}`;
  else if (r < 30) street += `, oficina ${randomInt(101, 610)}`;
  return { street, comuna: pick(COMUNAS) };
}

function randomEmail(name: string): string | null {
  if (!chance(0.6)) return null;
  const clean = name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .split(" ");
  const domain = pick(["gmail.com", "hotmail.com", "outlook.com"]);
  return `${clean[0]}.${clean[clean.length - 1]}${randomInt(1, 99)}@${domain}`;
}

function sourceIdFor(platform: Platform): string | null {
  switch (platform) {
    case "MERCADOLIBRE":
      return "2000018" + randomString(9, "0123456789");
    case "WOOCOMMERCE":
      return "WOO-" + randomString(5, "0123456789");
    case "SHOPIFY":
      return "SHF-" + randomString(5, ALNUM);
    default:
      return null;
  }
}

function makeEvent(status: OrderStatus, note: string, createdBy: string, at: Date): OrderEvent {
  return { id: cuid(), status, note, createdBy, createdAt: at.toISOString() };
}

interface BaseParts {
  storeId: string;
  platform: Platform;
  subStoreName?: string;
  customerName: string;
  customerPhone: string | null;
  customerEmail: string | null;
  addressStreet: string;
  addressComuna: string;
  packageCount: number;
  sourceId: string | null;
}

function randomBaseParts(): BaseParts {
  const platform = pickWeighted<Platform>([
    ["MERCADOLIBRE", 40],
    ["WOOCOMMERCE", 25],
    ["SHOPIFY", 15],
    ["MANUAL", 20],
  ]);

  let storeId: string;
  switch (platform) {
    case "MERCADOLIBRE":
      storeId = pick(["aurora", "central"]);
      break;
    case "WOOCOMMERCE":
      storeId = pick(["aurora", "bodega-express"]);
      break;
    case "SHOPIFY":
      storeId = "multiventas";
      break;
    default:
      storeId = pick(["despachos-rapidos", "punto-entrega-sur"]);
  }

  const subStoreName =
    storeId === "despachos-rapidos" && chance(0.5)
      ? pick(["Sucursal Norte", "Sucursal Centro", "Sucursal Sur"])
      : undefined;

  const customerName = randomFullName();
  const { street, comuna } = randomAddress();
  const packageCount = pickWeighted<number>([
    [1, 80],
    [2, 15],
    [3, 5],
  ]);

  return {
    storeId,
    platform,
    subStoreName,
    customerName,
    customerPhone: chance(0.92) ? randomPhone() : null,
    customerEmail: randomEmail(customerName),
    addressStreet: street,
    addressComuna: comuna,
    packageCount,
    sourceId: sourceIdFor(platform),
  };
}

function newOrderShell(parts: BaseParts, status: OrderStatus): Order {
  return {
    id: cuid(),
    orderNumber: randomOrderNumber(),
    qrCode: randomQrCode(),
    sourceId: parts.sourceId,
    externalId: status === "PENDING" ? null : randomExternalId(),
    storeId: parts.storeId,
    subStoreName: parts.subStoreName,
    platform: parts.platform,
    customerName: parts.customerName,
    customerPhone: parts.customerPhone,
    customerEmail: parts.customerEmail,
    addressStreet: parts.addressStreet,
    addressComuna: parts.addressComuna,
    packageCount: parts.packageCount,
    status,
    createdAt: "",
    events: [],
    labelPrinted: status !== "PENDING" && chance(0.3),
  };
}

function buildPending(): Order {
  const parts = randomBaseParts();
  const order = newOrderShell(parts, "PENDING");
  const createdAt = daysAgoDate(0, randomInt(8, 19), randomInt(0, 59));
  order.createdAt = createdAt.toISOString();
  order.events = [makeEvent("PENDING", "Pedido creado", "webhook", createdAt)];
  return order;
}

function buildReceived(): Order {
  const parts = randomBaseParts();
  const order = newOrderShell(parts, "RECEIVED");
  const createdAt = daysAgoDate(0, randomInt(7, 13), randomInt(0, 59));
  const receivedAt = new Date(createdAt.getTime() + randomInt(30, 150) * 60000);
  order.createdAt = createdAt.toISOString();
  order.receivedAt = receivedAt.toISOString();
  order.events = [
    makeEvent("PENDING", "Pedido creado", "webhook", createdAt),
    makeEvent("RECEIVED", "Recepcionado por Moovex", "Moovex", receivedAt),
  ];
  return order;
}

function buildInTransit(dayOffset: number): Order {
  const parts = randomBaseParts();
  const order = newOrderShell(parts, "IN_TRANSIT");
  const createdAt = daysAgoDate(dayOffset, randomInt(7, 12), randomInt(0, 59));
  const receivedAt = new Date(createdAt.getTime() + randomInt(30, 120) * 60000);
  const inTransitAt = new Date(receivedAt.getTime() + randomInt(30, 120) * 60000);
  order.createdAt = createdAt.toISOString();
  order.receivedAt = receivedAt.toISOString();
  order.inTransitAt = inTransitAt.toISOString();
  order.events = [
    makeEvent("PENDING", "Pedido creado", "webhook", createdAt),
    makeEvent("RECEIVED", "Recepcionado por Moovex", "Moovex", receivedAt),
    makeEvent("IN_TRANSIT", "En camino · Ruta asignada", "Moovex", inTransitAt),
  ];
  return order;
}

function buildDelivered(dayOffset: number): Order {
  const parts = randomBaseParts();
  const order = newOrderShell(parts, "DELIVERED");
  const createdAt = daysAgoDate(dayOffset, randomInt(7, 11), randomInt(0, 59));
  const receivedAt = new Date(createdAt.getTime() + randomInt(30, 90) * 60000);
  const inTransitAt = new Date(receivedAt.getTime() + randomInt(30, 90) * 60000);
  const deliveredAt = new Date(inTransitAt.getTime() + randomInt(60, 180) * 60000);
  order.createdAt = createdAt.toISOString();
  order.receivedAt = receivedAt.toISOString();
  order.inTransitAt = inTransitAt.toISOString();
  order.deliveredAt = deliveredAt.toISOString();

  const hasEvidence = chance(0.6);
  const receptorName = randomFullName();
  let deliveredNote = `Entregado · Recibió: ${receptorName}`;
  if (hasEvidence) {
    order.evidence = {
      photoUrl: "/evidence-placeholder.jpg",
      receptorName,
      receptorRut: generateRut(),
      note: pick(EVIDENCE_NOTES),
    };
  } else {
    deliveredNote = "Entregado · Cerrado automáticamente por Moovex";
  }

  order.events = [
    makeEvent("PENDING", "Pedido creado", "webhook", createdAt),
    makeEvent("RECEIVED", "Recepcionado por Moovex", "Moovex", receivedAt),
    makeEvent("IN_TRANSIT", "En camino · Ruta asignada", "Moovex", inTransitAt),
    makeEvent("DELIVERED", deliveredNote, "Moovex", deliveredAt),
  ];
  return order;
}

function buildIncident(): Order {
  const parts = randomBaseParts();
  const order = newOrderShell(parts, "INCIDENT");
  const createdAt = daysAgoDate(0, randomInt(7, 10), randomInt(0, 59));
  const receivedAt = new Date(createdAt.getTime() + randomInt(30, 90) * 60000);
  const inTransitAt = new Date(receivedAt.getTime() + randomInt(30, 90) * 60000);
  const incidentAt = new Date(inTransitAt.getTime() + randomInt(90, 240) * 60000);
  const reason = pick(INCIDENT_REASONS);
  order.createdAt = createdAt.toISOString();
  order.receivedAt = receivedAt.toISOString();
  order.inTransitAt = inTransitAt.toISOString();
  order.incidentReason = reason;
  order.events = [
    makeEvent("PENDING", "Pedido creado", "webhook", createdAt),
    makeEvent("RECEIVED", "Recepcionado por Moovex", "Moovex", receivedAt),
    makeEvent("IN_TRANSIT", "En camino · Ruta asignada", "Moovex", inTransitAt),
    makeEvent("INCIDENT", `No entregado · ${reason}`, "Moovex", incidentAt),
  ];
  return order;
}

function buildCancelled(): Order {
  const parts = randomBaseParts();
  const order = newOrderShell(parts, "CANCELLED");
  const createdAt = daysAgoDate(randomInt(0, 1), randomInt(8, 16), randomInt(0, 59));
  const cancelledAt = new Date(createdAt.getTime() + randomInt(20, 90) * 60000);
  order.createdAt = createdAt.toISOString();
  order.events = [
    makeEvent("PENDING", "Pedido creado", "webhook", createdAt),
    makeEvent("CANCELLED", "Pedido cancelado por la tienda", "Moovex", cancelledAt),
  ];
  return order;
}

export function generateOrders(): Order[] {
  seedRng(42);
  const orders: Order[] = [];
  for (let i = 0; i < 8; i++) orders.push(buildPending());
  for (let i = 0; i < 6; i++) orders.push(buildReceived());
  for (let i = 0; i < 25; i++) orders.push(buildInTransit(i < 18 ? 0 : 1));
  for (let i = 0; i < 45; i++) orders.push(buildDelivered(randomInt(0, 2)));
  for (let i = 0; i < 5; i++) orders.push(buildIncident());
  for (let i = 0; i < 2; i++) orders.push(buildCancelled());

  orders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  return orders;
}

export function generateAlerts(orders: Order[], stores: Store[]): Alert[] {
  seedRng(1337);
  const alerts: Alert[] = [];
  const now = () => daysAgoDate(0, undefined).getTime() - randomInt(5, 300) * 60000;

  const inTransit = [...orders.filter((o) => o.status === "IN_TRANSIT")].sort(
    (a, b) => new Date(a.inTransitAt!).getTime() - new Date(b.inTransitAt!).getTime()
  );
  const received = [...orders.filter((o) => o.status === "RECEIVED")].sort(
    (a, b) => new Date(a.receivedAt!).getTime() - new Date(b.receivedAt!).getTime()
  );
  const incidents = orders.filter((o) => o.status === "INCIDENT");

  inTransit.slice(0, 3).forEach((o) => {
    const hours = Math.max(4, Math.round(hoursAgo(o.inTransitAt!)));
    alerts.push({
      id: cuid(),
      type: "STALLED_IN_TRANSIT",
      severity: hours > 24 ? "critical" : "warning",
      message: `Pedido ${o.orderNumber} lleva ${hours}h en camino`,
      orderId: o.id,
      orderNumber: o.orderNumber,
      storeId: o.storeId,
      createdAt: new Date(now()).toISOString(),
      resolved: false,
    });
  });

  received.slice(0, 3).forEach((o) => {
    const hours = Math.max(1, Math.round(hoursAgo(o.receivedAt!)));
    alerts.push({
      id: cuid(),
      type: "NOT_SENT",
      severity: "warning",
      message: `Pedido ${o.orderNumber} lleva ${hours}h sin despachar`,
      orderId: o.id,
      orderNumber: o.orderNumber,
      storeId: o.storeId,
      createdAt: new Date(now()).toISOString(),
      resolved: false,
    });
  });

  incidents.slice(0, 3).forEach((o) => {
    alerts.push({
      id: cuid(),
      type: "DELIVERY_FAILED",
      severity: "critical",
      message: `Pedido ${o.orderNumber} — intento de entrega fallido (${o.incidentReason})`,
      orderId: o.id,
      orderNumber: o.orderNumber,
      storeId: o.storeId,
      createdAt: new Date(now()).toISOString(),
      resolved: false,
    });
  });

  const byStore: Record<string, number> = {};
  incidents.forEach((o) => {
    byStore[o.storeId] = (byStore[o.storeId] ?? 0) + 1;
  });
  Object.entries(byStore)
    .filter(([, count]) => count >= 2)
    .forEach(([storeId, count]) => {
      const store = stores.find((s) => s.id === storeId);
      if (!store) return;
      alerts.push({
        id: cuid(),
        type: "MULTIPLE_INCIDENTS",
        severity: "critical",
        message: `${store.name} tiene ${count} incidentes hoy`,
        storeId,
        createdAt: new Date(now()).toISOString(),
        resolved: false,
      });
    });

  return alerts.slice(0, 12);
}

// ── Solo en moovex-app ──
// Lote que llega a bodega en la demo. Usa otra semilla para no alterar los
// pedidos de generateOrders(), que son idénticos a los del panel moovex-demo.
export function generateIntake(count: number): Order[] {
  seedRng(2026);
  return Array.from({ length: count }, () => buildPending());
}
