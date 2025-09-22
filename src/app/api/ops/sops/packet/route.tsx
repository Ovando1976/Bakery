import React from "react";
import type { NextRequest } from "next/server";
import { db } from "@/lib/firebase";
import { collection, getDocs } from "firebase/firestore";
import { Document, Page, Text, View, StyleSheet, pdf } from "@react-pdf/renderer";

export const runtime = "nodejs";

const styles = StyleSheet.create({
  page: { padding: 24, fontSize: 11, fontFamily: "Helvetica" },
  h1: { fontSize: 16, marginBottom: 8 },
  h2: { fontSize: 13, marginTop: 10, marginBottom: 4 },
  body: { fontSize: 11, lineHeight: 1.35 },
  tag: { fontSize: 9, color: "#555" },
});

// Add this helper anywhere above GET (or inside it)
function toArrayBuffer(u8: Uint8Array): ArrayBuffer {
  const ab = new ArrayBuffer(u8.byteLength);
  new Uint8Array(ab).set(u8);
  return ab;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const shift = (searchParams.get("shift") || "").trim();
  const stations = (searchParams.get("stations") || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const title = searchParams.get("title") || "SOP Packet";

  // Load SOPs
  const snap = await getDocs(collection(db, "opsSOPs"));
  let sops = snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));

  // Filter by station tags
  if (stations.length) {
    sops = sops.filter((s: any) => {
      const tags = (s.tags || []).map((t: string) => t.toLowerCase());
      return stations.some((st) => tags.includes(st.toLowerCase()));
    });
  }
  // Filter by shift tag
  if (shift) {
    sops = sops.filter((s: any) => {
      const tags = (s.tags || []).map((t: string) => t.toLowerCase());
      return tags.includes(shift.toLowerCase());
    });
  }

  // Compose PDF with JSX
  const Doc = (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.h1}>
          {title}
          {shift ? ` — ${shift}` : ""}
          {stations.length ? ` • ${stations.join(", ")}` : ""}
        </Text>

        {sops.map((s: any) => (
          <View key={s.id} wrap={false}>
            <Text style={styles.h2}>{s.title}</Text>
            {Array.isArray(s.tags) && s.tags.length > 0 ? (
              <Text style={styles.tag}>{s.tags.join(" • ")}</Text>
            ) : null}
            <Text style={styles.body}>{String(s.bodyMD || "")}</Text>
          </View>
        ))}

        {sops.length === 0 ? <Text>No SOPs match these filters.</Text> : null}
      </Page>
    </Document>
  );

  // Generate bytes (may be Buffer/Uint8Array/stream depending on env)
  const result: any = await pdf(Doc).toBuffer();

  // Normalize to Uint8Array
  let bytes: Uint8Array;
  if (result instanceof Uint8Array) {
    bytes = result;
  } else if (typeof (globalThis as any).Buffer !== "undefined" && result instanceof (globalThis as any).Buffer) {
    bytes = new Uint8Array(result);
  } else if (result && typeof result.getReader === "function") {
    // Web ReadableStream
    const reader = result.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        total += value.byteLength;
      }
    }
    bytes = new Uint8Array(total);
    let off = 0;
    for (const c of chunks) {
      bytes.set(c, off);
      off += c.byteLength;
    }
  } else {
    bytes = new Uint8Array();
  }

  // ... inside GET, after you produced `bytes: Uint8Array` ...
  const ab = toArrayBuffer(bytes); // force a proper ArrayBuffer (not SharedArrayBuffer-like)

  return new Response(ab, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'inline; filename="sop-packet.pdf"',
      "Cache-Control": "no-store",
    },
  });
}