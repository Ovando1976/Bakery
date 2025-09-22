export type Station = "Bake" | "Finish" | "Cold" | "Drinks" | "Packing";
export type MenuModifier =
  | { id: string; type: "select"; options: { v: string; delta?: number }[] }
  | { id: string; type: "text"; max?: number; deltaPerChar?: number };
export interface MenuItem { id?: string; name: string; slug: string; category: string; basePrice: number; images?: string[]; tags?: string[]; modifiers?: MenuModifier[]; allergens?: string[]; leadTimeHours?: number; stations: Station[]; active?: boolean; }
export interface OrderItemSelection { [k: string]: string; }
export interface OrderItem { itemId: string; name: string; qty: number; selected?: OrderItemSelection; unitPrice: number; lineTotal: number; stations: Station[]; }
export interface FulfillmentInfo { type: "pickup" | "delivery"; slot: string; locationId: string; address?: { line1?: string; city?: string; region?: string; postal?: string }; }
export interface Order {
  userId?: string; channel: "web" | "mobile" | "pos"; items: OrderItem[];
  subtotal: number; discount?: number; tax?: number; tip?: number; total: number;
  status: "queued" | "in_production" | "ready" | "out_for_delivery" | "delivered" | "cancelled";
  fulfillment: FulfillmentInfo; timeline?: { s: string; t: number }[];
  payment?: { provider: "stripe"; intentId?: string; paid?: boolean }; notes?: string; capacityKey?: string;
}
export function priceWithModifiers(base: number, selection?: OrderItemSelection, modifiers?: MenuModifier[]): number {
  if (!modifiers || !selection) return base; let total = base;
  for (const m of modifiers) { const sv = selection[m.id]; if (!sv) continue;
    if (m.type === "select") { const opt = m.options.find(o => o.v === sv); if (opt?.delta != null) total += opt.delta; }
    else if (m.type === "text" && m.deltaPerChar != null) total += (sv?.length || 0) * m.deltaPerChar;
  } return Math.max(0, Math.round(total * 100) / 100);
}
export function makeCapacityKey(isoSlot: string, locationId: string, stations: Station[]) { const stationKey = stations.slice().sort().join(","); const day = isoSlot.split("T")[0]; return `${day}::${locationId}::${stationKey}`; }
