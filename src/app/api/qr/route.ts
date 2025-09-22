import { NextRequest } from "next/server";
import QR from "qrcode";
export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const text = searchParams.get("text") || "";
  const type = (searchParams.get("type") || "svg").toLowerCase();
  if (!text) return new Response("Missing text", { status: 400 });

  if (type === "png") {
    const buf = await QR.toBuffer(text, { type: "png", margin: 1, scale: 8 });
    return new Response(new Uint8Array(buf), { status: 200, headers: { "Content-Type": "image/png" } });
  } else {
    const svg = await QR.toString(text, { type: "svg", margin: 1, scale: 8 });
    return new Response(svg, { status: 200, headers: { "Content-Type": "image/svg+xml" } });
  }
}