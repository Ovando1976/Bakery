import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

const exts = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif"]);

export async function GET() {
  try {
    const dir = path.join(process.cwd(), "public", "menu");
    const files = fs.existsSync(dir)
      ? fs
          .readdirSync(dir)
          .filter((f) => exts.has(path.extname(f).toLowerCase()))
      : [];
    const items = files.map((f) => ({
      file: f,
      url: `/menu/${f}`,
      slug: path.basename(f, path.extname(f)).toLowerCase(),
    }));
    return NextResponse.json({ items });
  } catch (e: any) {
    return NextResponse.json({ items: [], error: e.message }, { status: 200 });
  }
}
