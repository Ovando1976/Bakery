"use client";
import { useEffect, useMemo, useState } from "react";
import { app } from "../../lib/firebase";
import {
  getFirestore,
  collection,
  getDocs,
  doc,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";

type Lib = { file: string; url: string; slug: string };
type Item = { id: string; name: string; slug?: string; images?: string[] };

export default function MediaLibraryPage() {
  const db = getFirestore(app);
  const [lib, setLib] = useState<Lib[]>([]);
  const [menu, setMenu] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const r = await fetch("/api/media/menu");
      const j = await r.json();
      setLib(j.items || []);
      const snap = await getDocs(collection(db, "menuItems"));
      setMenu(snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) })));
      setLoading(false);
    })().catch(console.error);
  }, [db]);

  const libMap = useMemo(() => new Map(lib.map((i) => [i.slug, i.url])), [lib]);
  const unmatchedImages = lib.filter(
    (i) => !menu.some((m) => (m.slug || m.name || "").toLowerCase() === i.slug)
  );
  const itemsMissingImg = menu.filter((m) => !m.images?.[0]);

  async function apply(itemId: string, url: string) {
    try {
      await updateDoc(doc(db, "menuItems", itemId), {
        images: [url],
        updatedAt: serverTimestamp(),
        updatedBy: "admin",
      } as any);
      setMenu((prev) =>
        prev.map((p) => (p.id === itemId ? { ...p, images: [url] } : p))
      );
      alert("Linked image");
    } catch (e: any) {
      alert(`Failed: ${e?.message || e}`);
    }
  }

  if (loading) return <main>Loading…</main>;

  return (
    <main>
      <h2 className="text-xl font-medium mb-3">Media Library (/public/menu)</h2>

      <div className="mb-4 text-sm opacity-70">
        Images: {lib.length} • Menu items: {menu.length} • Items missing image:{" "}
        {itemsMissingImg.length} • Unmatched files: {unmatchedImages.length}
      </div>

      <h3 className="font-medium mb-2">Items missing images</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {itemsMissingImg.map((m) => {
          const key = (m.slug || m.name || "").toLowerCase();
          const guess = libMap.get(key);
          return (
            <div key={m.id} className="rounded border p-3">
              <div className="text-sm font-medium">{m.name}</div>
              <div className="text-xs opacity-70">
                slug: {m.slug || "(none)"}
              </div>
              {guess ? (
                <div className="mt-2 flex items-center gap-2">
                  <img
                    src={guess}
                    className="h-14 w-14 object-cover rounded border"
                  />
                  <button
                    className="text-xs rounded border px-2 py-1"
                    onClick={() => apply(m.id, guess)}
                  >
                    Apply guess
                  </button>
                  <a href={guess} className="text-xs underline" target="_blank">
                    Open
                  </a>
                </div>
              ) : (
                <div className="text-xs mt-2 opacity-70">
                  No filename matches this slug yet.
                </div>
              )}
            </div>
          );
        })}
      </div>

      <h3 className="font-medium mt-6 mb-2">Unmatched files (no menu slug)</h3>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {unmatchedImages.map((i) => (
          <div key={i.file} className="rounded border p-2">
            <img
              src={i.url}
              className="h-24 w-full object-cover rounded border"
            />
            <div className="text-[11px] mt-1 break-all">{i.file}</div>
            <div className="text-[11px] opacity-70">slug: {i.slug}</div>
          </div>
        ))}
      </div>
    </main>
  );
}
