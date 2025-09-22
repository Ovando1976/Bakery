"use client";
import { useEffect, useState, useMemo } from "react";
import { app } from "../../lib/firebase";
import {
  getFirestore,
  collection,
  getDocs,
  query,
  orderBy,
} from "firebase/firestore";

function exportLeadsCsv(leads: any[]) {
  const headers = [
    "id",
    "name",
    "email",
    "phone",
    "date",
    "type",
    "guests",
    "status",
    "notes",
  ];
  const rows = leads.map((l) => [
    l.id,
    l.client?.name || "",
    l.client?.email || "",
    l.client?.phone || "",
    l.event?.date || "",
    l.event?.type || "",
    String(l.event?.guests || 0),
    l.status || "",
    (l.notes || "").replace(/\s+/g, " ").trim(),
  ]);
  const csv = [headers, ...rows].map((r) => r.join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "catering_leads.csv";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
function exportQuotesCsv(quotes: any[]) {
  const headers = [
    "id",
    "client",
    "email",
    "phone",
    "date",
    "type",
    "guests",
    "status",
    "subtotal",
    "fee",
    "tax",
    "total",
    "deposit",
  ];
  const rows = quotes.map((q) => [
    q.id,
    q.client?.name || "",
    q.client?.email || "",
    q.client?.phone || "",
    q.event?.date || "",
    q.event?.type || "",
    String(q.event?.guests || 0),
    q.status || "",
    String(q.subtotal || 0),
    String(q.serviceFee || 0),
    String(q.tax || 0),
    String(q.total || 0),
    String(q.depositRequired || 0),
  ]);
  const csv = [headers, ...rows].map((r) => r.join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "catering_quotes.csv";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function CateringHome() {
  const db = getFirestore(app);
  const [leads, setLeads] = useState<any[]>([]);
  const [quotes, setQuotes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const lSnap = await getDocs(
        query(collection(db, "cateringLeads"), orderBy("createdAt", "desc"))
      );
      const qSnap = await getDocs(
        query(collection(db, "cateringQuotes"), orderBy("updatedAt", "desc"))
      );
      setLeads(lSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setQuotes(qSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    })();
  }, [db]);

  const counts = useMemo(() => {
    const leadByStatus: Record<string, number> = {};
    for (const l of leads) {
      leadByStatus[l.status || "new"] =
        (leadByStatus[l.status || "new"] || 0) + 1;
    }
    const quoteByStatus: Record<string, number> = {};
    for (const q of quotes) {
      quoteByStatus[q.status || "draft"] =
        (quoteByStatus[q.status || "draft"] || 0) + 1;
    }
    return { leadByStatus, quoteByStatus };
  }, [leads, quotes]);

  function exportLeadsCsv(leads: any[]) {
    const headers = [
      "id",
      "name",
      "email",
      "phone",
      "date",
      "type",
      "guests",
      "status",
      "notes",
    ];
    const rows = leads.map((l) => [
      l.id,
      l.client?.name || "",
      l.client?.email || "",
      l.client?.phone || "",
      l.event?.date || "",
      l.event?.type || "",
      String(l.event?.guests || 0),
      l.status || "",
      (l.notes || "").replace(/\s+/g, " ").trim(),
    ]);
    const csv = [headers, ...rows].map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "catering_leads.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }
  function exportQuotesCsv(quotes: any[]) {
    const headers = [
      "id",
      "client",
      "email",
      "phone",
      "date",
      "type",
      "guests",
      "status",
      "subtotal",
      "fee",
      "tax",
      "total",
      "deposit",
    ];
    const rows = quotes.map((q) => [
      q.id,
      q.client?.name || "",
      q.client?.email || "",
      q.client?.phone || "",
      q.event?.date || "",
      q.event?.type || "",
      String(q.event?.guests || 0),
      q.status || "",
      String(q.subtotal || 0),
      String(q.serviceFee || 0),
      String(q.tax || 0),
      String(q.total || 0),
      String(q.depositRequired || 0),
    ]);
    const csv = [headers, ...rows].map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "catering_quotes.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="max-w-6xl mx-auto p-6">
      <h1 className="text-2xl font-semibold mb-4">Catering</h1>
      <div className="flex items-center gap-2">
        <button
          className="text-xs rounded border px-2 py-1"
          onClick={() => exportLeadsCsv(leads)}
        >
          Export Leads CSV
        </button>
        <button
          className="text-xs rounded border px-2 py-1"
          onClick={() => exportQuotesCsv(quotes)}
        >
          Export Quotes CSV
        </button>
      </div>
      {loading ? (
        <div>Loading…</div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-6">
            <Stat title="Leads" value={leads.length} />
            <Stat title="Quotes" value={quotes.length} />
            <Stat
              title="This Week (leads)"
              value={
                leads.filter((l) => {
                  const t =
                    l.createdAt?.toDate?.() || new Date(l.createdAt || 0);
                  const now = new Date();
                  const w = (now.getTime() - t.getTime()) / 86400000;
                  return w <= 7;
                }).length
              }
            />
          </div>

          <section className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-lg font-medium">Recent Leads</h2>
              <a href="/catering/leads" className="text-sm underline">
                View all
              </a>
            </div>
            <ul className="divide-y rounded border">
              {leads.slice(0, 5).map((l) => (
                <li
                  key={l.id}
                  className="p-3 flex items-center justify-between"
                >
                  <div>
                    <div className="font-medium">{l.client?.name}</div>
                    <div className="text-xs opacity-70">
                      {l.client?.email} • {l.client?.phone}
                    </div>
                    <div className="text-xs opacity-70">
                      {l.event?.date || ""} • {l.event?.type || ""} • guests:{" "}
                      {l.event?.guests || 0}
                    </div>
                  </div>
                  <div className="text-xs px-2 py-1 rounded border">
                    {l.status || "new"}
                  </div>
                  <a
                    className="text-xs underline"
                    href={`/catering/leads/${l.id}`}
                  >
                    Open
                  </a>
                </li>
              ))}
              {!leads.length && (
                <li className="p-3 text-sm opacity-70">No leads yet.</li>
              )}
            </ul>
          </section>

          <section>
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-lg font-medium">Recent Quotes</h2>
              <a href="/catering/packages" className="text-sm underline">
                Packages
              </a>
              <a href="/catering/leads" className="text-sm underline">
                Create from lead
              </a>
            </div>
            <ul className="divide-y rounded border">
              {quotes.slice(0, 5).map((q) => (
                <li
                  key={q.id}
                  className="p-3 flex items-center justify-between"
                >
                  <div>
                    <div className="font-medium">
                      {q.client?.name} • {q.event?.type || ""}
                    </div>
                    <div className="text-xs opacity-70">
                      {q.event?.date || ""} • {q.event?.guests || 0} guests
                    </div>
                    <div className="text-xs opacity-70">
                      Total: ${Number(q.total || 0).toFixed(2)}
                    </div>
                  </div>
                  <div className="text-xs px-2 py-1 rounded border">
                    {q.status || "draft"}
                  </div>
                  <a
                    className="text-xs underline"
                    href={`/catering/quotes/${q.id}`}
                  >
                    Open
                  </a>
                </li>
              ))}
              {!quotes.length && (
                <li className="p-3 text-sm opacity-70">No quotes yet.</li>
              )}
            </ul>
          </section>
        </>
      )}
    </main>
  );
}

function Stat({ title, value }: { title: string; value: number | string }) {
  return (
    <div className="rounded border p-4">
      <div className="text-xs opacity-60">{title}</div>
      <div className="text-2xl font-semibold">{value}</div>
    </div>
  );
}
