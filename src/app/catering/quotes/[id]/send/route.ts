import { NextRequest } from "next/server";
import sg from "@sendgrid/mail";
import { app } from "../../../../../lib/firebase";
import { getFirestore, doc, getDoc } from "firebase/firestore";

export const runtime = "nodejs";

export async function POST(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const KEY = process.env.SENDGRID_API_KEY!;
    const FROM = process.env.FROM_EMAIL!;
    if (!KEY || !FROM)
      return new Response("Missing SendGrid env", { status: 500 });
    sg.setApiKey(KEY);

    const db = getFirestore(app);
    const snap = await getDoc(doc(db, "cateringQuotes", params.id));
    if (!snap.exists()) return new Response("Quote not found", { status: 404 });
    const q: any = { id: snap.id, ...snap.data() };

    const viewUrl = `${
      process.env.NEXT_PUBLIC_BASE_URL || ""
    }/catering/quotes/${q.id}/view`;
    const printUrl = `${
      process.env.NEXT_PUBLIC_BASE_URL || ""
    }/catering/quotes/${q.id}/print`;

    const to = q?.client?.email;
    if (!to) return new Response("Quote has no client email", { status: 400 });

    const subject = `Your catering quote • ${q.client?.name || ""}`;
    const html = `
      <div style="font-family:system-ui,Segoe UI,Roboto,Arial">
        <h2 style="margin:0 0 8px">Three Little Birds — Catering Quote</h2>
        <p style="margin:0 0 12px">${q.event?.type || ""} • ${
      q.event?.date || ""
    } • guests: ${q.event?.guests || 0}</p>
        <table cellpadding="6" cellspacing="0" style="border-collapse:collapse;border:1px solid #e5e7eb">
          <thead>
            <tr style="background:#f9fafb">
              <th align="left">Item</th><th align="left">Unit</th>
              <th align="right">Qty</th><th align="right">Unit Price</th><th align="right">Line Total</th>
            </tr>
          </thead>
          <tbody>
            ${(q.lineItems || [])
              .map(
                (l: any) => `
              <tr style="border-top:1px solid #e5e7eb">
                <td>${l.name}</td><td>${l.unit || ""}</td>
                <td align="right">${l.qty}</td><td align="right">$${Number(
                  l.unitPrice
                ).toFixed(2)}</td>
                <td align="right">$${(
                  Number(l.unitPrice) * Number(l.qty)
                ).toFixed(2)}</td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>
        <p style="margin:12px 0 0">Subtotal: <b>$${Number(
          q.subtotal || 0
        ).toFixed(2)}</b></p>
        <p style="margin:4px 0 0">Service fee: <b>$${Number(
          q.serviceFee || 0
        ).toFixed(2)}</b> — Tax: <b>$${Number(q.tax || 0).toFixed(2)}</b></p>
        <p style="margin:4px 0 12px;font-size:16px">Total: <b>$${Number(
          q.total || 0
        ).toFixed(2)}</b>${
      q.depositRequired
        ? ` • Deposit: <b>$${Number(q.depositRequired).toFixed(2)}</b>`
        : ""
    }</p>

        <p><a href="${viewUrl}" style="background:#2F855A;color:#fff;padding:10px 14px;border-radius:8px;text-decoration:none">View / Accept</a>
           <a href="${printUrl}" style="margin-left:10px;color:#2F855A">Print</a></p>
        <p style="color:#64748b;">If you have questions, just reply to this email.</p>
      </div>`;

    await sg.send({ to, from: process.env.FROM_EMAIL!, subject, html });
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (e: any) {
    return new Response(String(e?.message || e), { status: 500 });
  }
}
