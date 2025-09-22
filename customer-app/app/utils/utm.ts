import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Linking from "expo-linking";

const STORAGE_KEY = "utm.v1";

export type UTM = {
  source?: string;
  medium?: string;
  campaign?: string;
  campaignId?: string;
  term?: string;
  content?: string;
  promo?: string;
  gclid?: string;
  fbclid?: string;
  referrer?: string;
  at?: string; // ISO timestamp when captured
};

let cached: UTM | null = null;

/** Parse a query string or URL into a UTM object */
function parseUtmFromUrl(urlOrQuery: string): UTM | null {
  try {
    let search = urlOrQuery;
    // If it's a full URL, extract the search/query part
    if (urlOrQuery.includes("://")) {
      const u = new URL(urlOrQuery);
      search = u.search || "";
    }
    if (search.startsWith("?")) search = search.slice(1);
    const p = new URLSearchParams(search);

    const utm: UTM = {
      source:   p.get("utm_source")   || undefined,
      medium:   p.get("utm_medium")   || undefined,
      campaign: p.get("utm_campaign") || undefined,
      campaignId: p.get("utm_campaign_id") || p.get("campaignId") || undefined,
      term:     p.get("utm_term")     || undefined,
      content:  p.get("utm_content")  || undefined,
      promo:    p.get("promo")        || p.get("coupon") || undefined,
      gclid:    p.get("gclid")        || undefined,
      fbclid:   p.get("fbclid")       || undefined,
      at:       new Date().toISOString(),
    };

    // If nothing present, return null
    return Object.values(utm).some(Boolean) ? utm : null;
  } catch {
    return null;
  }
}

/** Merge new UTM into old, preferring values that exist */
function mergeUtm(oldUtm: UTM | null, nextUtm: UTM): UTM {
  return {
    source:   nextUtm.source   || oldUtm?.source,
    medium:   nextUtm.medium   || oldUtm?.medium,
    campaign: nextUtm.campaign || oldUtm?.campaign,
    campaignId: nextUtm.campaignId || oldUtm?.campaignId,
    term:     nextUtm.term     || oldUtm?.term,
    content:  nextUtm.content  || oldUtm?.content,
    promo:    nextUtm.promo    || oldUtm?.promo,
    gclid:    nextUtm.gclid    || oldUtm?.gclid,
    fbclid:   nextUtm.fbclid   || oldUtm?.fbclid,
    referrer: nextUtm.referrer || oldUtm?.referrer,
    at:       nextUtm.at || oldUtm?.at,
  };
}

/**
 * Capture UTM parameters from the current location (web) or initial URL (native).
 * Idempotent: merges into any stored UTM and keeps the most complete set.
 */
export async function captureUtmFromLocation(): Promise<void> {
  try {
    let utm: UTM | null = null;

    if (Platform.OS === "web" && typeof window !== "undefined") {
      const search = window.location?.search || "";
      utm = parseUtmFromUrl(search);
      // Best effort referrer on web
      if (utm && document?.referrer && !utm.referrer) utm.referrer = document.referrer;
    } else {
      const initial = await Linking.getInitialURL();
      if (initial) {
        // expo-linking parse also works, but URLSearchParams is fine
        utm = parseUtmFromUrl(initial);
      }
    }

    if (!utm) return;

    const existingRaw = await AsyncStorage.getItem(STORAGE_KEY);
    const existing: UTM | null = existingRaw ? JSON.parse(existingRaw) : null;
    const merged = mergeUtm(existing, utm);

    cached = merged;
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
  } catch {
    // swallow — attribution should never crash the app
  }
}

/** Async getter — preferred */
export async function getUtm(): Promise<UTM | null> {
  try {
    if (cached) return cached;
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    cached = raw ? (JSON.parse(raw) as UTM) : null;
    return cached;
  } catch {
    return null;
  }
}

/** Sync accessor (returns the last cached value, may be null on first load) */
export function getUtmSync(): UTM | null {
  return cached;
}