// customer-app/lib/api.ts
import { Platform } from "react-native";
import Constants from "expo-constants";

type CartItem = { itemId: string; name: string; qty: number; basePrice: number };
type CommonPayload = {
  org: string;
  site: string;
  uid?: string | null;
  cart: CartItem[];
  pickupAtISO: string;
};

/** Resolve API base safely across web/native, env/extra, dev/prod */
function resolveApiBase(): string {
  // Prefer explicit env
  let base =
    process.env.EXPO_PUBLIC_API_BASE ||
    (Constants.expoConfig?.extra as any)?.EXPO_PUBLIC_API_BASE ||
    "";

  // On web, empty means "same origin"
  if (Platform.OS === "web") {
    if (!base) base = ""; // same-origin fetches like "/api/..."
  } else {
    // On native, we must have an absolute URL (http(s)://)
    // If missing, try a dev-friendly guess (Metro cannot serve API)
    if (!base) {
      // If you expose an API from your Next/Express, set EXPO_PUBLIC_API_BASE in .env
      // Fallback to localhost for emulators if nothing is set:
      base = "http://10.0.2.2:3001"; // Android emulator localhost
      // iOS sim alt: http://127.0.0.1:3001 or use your LAN IP
    }
  }

  // Normalize: strip trailing slash
  return base.replace(/\/+$/, "");
}

const API_BASE = resolveApiBase();

/** Small fetch wrapper with timeout + better errors */
async function fetchJSON<T>(url: string, init?: RequestInit, timeoutMs = 15000): Promise<T> {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
      signal: ctrl.signal,
      ...init,
    });

    const text = await res.text(); // read once
    if (!res.ok) {
      // Try parse JSON error; otherwise surface text
      try {
        const data = JSON.parse(text);
        throw new Error(data?.error || data?.message || text || `HTTP ${res.status}`);
      } catch {
        throw new Error(text || `HTTP ${res.status}`);
      }
    }
    return text ? (JSON.parse(text) as T) : ({} as T);
  } catch (e: any) {
    // Add context so it’s obvious in console / redbox
    const suffix = e?.name === "AbortError" ? " (timeout)" : "";
    const msg = e?.message || String(e);
    console.error(`[API] ${url} failed${suffix}:`, msg);
    throw new Error(msg + suffix);
  } finally {
    clearTimeout(id);
  }
}

/** Join base + path safely */
function buildUrl(path: string): string {
  if (!path.startsWith("/")) path = `/${path}`;
  // On web with same-origin base (''), we still want a leading '/'
  return `${API_BASE}${path}`;
}

/** POST helper */
export async function postJSON<T>(path: string, body: unknown, timeoutMs?: number): Promise<T> {
  const url = buildUrl(path);
  return fetchJSON<T>(url, {
    method: "POST",
    body: JSON.stringify(body ?? {}),
  }, timeoutMs);
}

/** Health check helper (optional) */
export async function ping(): Promise<{ ok: true; ts: string }> {
  return fetchJSON(buildUrl("/api/ping"));
}

/** ---- Stripe PaymentSheet (native) ----
 * Returns: { paymentIntent, ephemeralKey, customer }
 */
export async function createPaymentSheet(payload: CommonPayload): Promise<{
  paymentIntent: string;
  ephemeralKey: string;
  customer: string;
}> {
  return postJSON("/createPaymentSheet", payload);
}

/** Confirm order after successful PaymentSheet: returns { orderId } */
export async function confirmOrder(payload: CommonPayload & { paymentIntentId: string }): Promise<{
  orderId: string;
}> {
  return postJSON("/confirmOrder", payload);
}

/** ---- Stripe Checkout (web) ----
 * Ask backend to create a Checkout Session; returns { sessionId }
 */
export async function createCheckoutSession(payload: CommonPayload): Promise<{ sessionId: string }> {
  return postJSON("/createCheckoutSession", payload);
}