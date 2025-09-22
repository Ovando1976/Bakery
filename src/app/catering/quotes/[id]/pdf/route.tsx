// apps/admin-web/app/catering/quotes/[id]/pdf/route.tsx
import { NextRequest } from "next/server";
import { app } from "../../../../../lib/firebase";
import { getFirestore, doc, getDoc } from "firebase/firestore";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  pdf,
} from "@react-pdf/renderer";

export const runtime = "nodejs";

// Shapes just to help TS locally
type Line = { name: string; unit?: string; qty: number; unitPrice: number };

const styles = StyleSheet.create({
  page: { padding: 24, fontSize: 11, fontFamily: "Helvetica" },
  h1: { fontSize: 18, marginBottom: 6 },
  h2: { fontSize: 12, marginTop: 10, marginBottom: 4 },
  row: { flexDirection: "row", justifyContent: "space-between" },
  tableHeader: {
    flexDirection: "row",
    borderBottomWidth: 1,
    paddingBottom: 4,
    marginBottom: 4,
  },
  th: { flex: 1, fontSize: 10, fontWeight: 700 },
  cellRow: {
    flexDirection: "row",
    paddingVertical: 2,
    borderBottomWidth: 0.5,
    borderColor: "#ddd",
  },
  td: { flex: 1, fontSize: 10 },
  right: { textAlign: "right" as const },
});

const money = (n: number) => `$${(Number(n) || 0).toFixed(2)}`;

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const db = getFirestore(app);
  const snap = await getDoc(doc(db, "cateringQuotes", params.id));
  if (!snap.exists()) return new Response("Not found", { status: 404 });

  const q: any = { id: snap.id, ...snap.data() };

  const Doc = (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.h1}>Three Little Birds — Catering Quote</Text>

        <View style={styles.row}>
          <View>
            <Text>Client: {q.client?.name || ""}</Text>
            <Text>{q.client?.email || ""}</Text>
            <Text>{q.client?.phone || ""}</Text>
          </View>
          <View>
            <Text>Quote ID: {q.id}</Text>
            <Text>Status: {q.status || "draft"}</Text>
          </View>
        </View>

        <Text style={styles.h2}>Event</Text>
        <View style={styles.row}>
          <Text>{q.event?.type || ""}</Text>
          <Text>{q.event?.date || ""}</Text>
          <Text>Guests: {q.event?.guests || 0}</Text>
          {q.event?.venue ? <Text>Venue: {q.event.venue}</Text> : null}
        </View>

        <Text style={styles.h2}>Items</Text>
        <View style={styles.tableHeader}>
          <Text style={styles.th}>Item</Text>
          <Text style={[styles.th, styles.right]}>Unit</Text>
          <Text style={[styles.th, styles.right]}>Qty</Text>
          <Text style={[styles.th, styles.right]}>Unit</Text>
          <Text style={[styles.th, styles.right]}>Total</Text>
        </View>

        {(q.lineItems || []).map((l: Line, i: number) => (
          <View key={i} style={styles.cellRow}>
            <Text style={styles.td}>{l.name}</Text>
            <Text style={[styles.td, styles.right]}>{l.unit || ""}</Text>
            <Text style={[styles.td, styles.right]}>{l.qty}</Text>
            <Text style={[styles.td, styles.right]}>{money(l.unitPrice)}</Text>
            <Text style={[styles.td, styles.right]}>
              {money(l.qty * l.unitPrice)}
            </Text>
          </View>
        ))}

        <View style={{ marginTop: 8, gap: 2 }}>
          <View style={styles.row}>
            <Text>Subtotal</Text>
            <Text>{money(q.subtotal || 0)}</Text>
          </View>
          <View style={styles.row}>
            <Text>Service fee</Text>
            <Text>{money(q.serviceFee || 0)}</Text>
          </View>
          <View style={styles.row}>
            <Text>Tax</Text>
            <Text>{money(q.tax || 0)}</Text>
          </View>
          <View style={styles.row}>
            <Text>Total</Text>
            <Text>{money(q.total || 0)}</Text>
          </View>
          {q.depositRequired ? (
            <View style={styles.row}>
              <Text>Deposit</Text>
              <Text>{money(q.depositRequired)}</Text>
            </View>
          ) : null}
        </View>

        {q.notes ? (
          <>
            <Text style={styles.h2}>Notes</Text>
            <Text>{q.notes}</Text>
          </>
        ) : null}
      </Page>
    </Document>
  );

  // Use toBuffer() (not a ReadableStream) so Response accepts it cleanly.
  const blob = await pdf(Doc).toBlob();
const arrayBuf = await blob.arrayBuffer();
return new Response(arrayBuf,  {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="quote-${q.id}.pdf"`,
    },
  });
}
