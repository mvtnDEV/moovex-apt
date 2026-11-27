export type OrderStatus =
  | "PENDING"
  | "RECEIVED"
  | "IN_TRANSIT"
  | "DELIVERED"
  | "INCIDENT"
  | "CANCELLED";

export type Platform = "MERCADOLIBRE" | "WOOCOMMERCE" | "SHOPIFY" | "MANUAL";

export type UserRole = "SUPER_ADMIN" | "STORE_ADMIN";

export interface Store {
  id: string;
  name: string;
  platforms: Platform[];
  pickupAddress: string;
  active: boolean;
}

export interface OrderEvent {
  id: string;
  status: OrderStatus;
  note: string;
  createdBy: string;
  createdAt: string;
}

export interface DeliveryEvidence {
  photoUrl: string;
  receptorName: string;
  receptorRut: string;
  note?: string;
  /** Firma de quien recibe: trazo SVG sobre un lienzo de 320 x 140 */
  signature?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  qrCode: string;
  sourceId: string | null;
  externalId: string | null;
  storeId: string;
  subStoreName?: string;
  platform: Platform;
  customerName: string;
  customerPhone: string | null;
  customerEmail: string | null;
  addressStreet: string;
  addressComuna: string;
  addressNotes?: string;
  packageCount: number;
  status: OrderStatus;
  createdAt: string;
  receivedAt?: string;
  inTransitAt?: string;
  deliveredAt?: string;
  incidentReason?: string;
  evidence?: DeliveryEvidence;
  events: OrderEvent[];
  labelPrinted?: boolean;
}

export type AlertType =
  | "STALLED_IN_TRANSIT"
  | "NOT_SENT"
  | "DELIVERY_FAILED"
  | "MULTIPLE_INCIDENTS";

export type AlertSeverity = "warning" | "critical";

export interface Alert {
  id: string;
  type: AlertType;
  severity: AlertSeverity;
  message: string;
  orderId?: string;
  orderNumber?: string;
  storeId?: string;
  createdAt: string;
  resolved: boolean;
}

export interface User {
  id: string;
  email: string;
  password: string;
  name: string;
  role: UserRole;
  storeId?: string;
}
