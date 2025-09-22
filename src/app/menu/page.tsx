"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { app } from "../../lib/firebase";
import {
  getFirestore,
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  writeBatch,
  serverTimestamp,
} from "firebase/firestore";
import { priceWithModifiers } from "@/shared/index";
import type { MenuItem, Station, MenuModifier } from "@/shared/index";
import clsx from "clsx";

/* ------------------------- helpers ------------------------- */
function modOptions(mods: MenuModifier[] | undefined, id: string): string[] {
  const found = (mods || []).find((m) => m?.id === id);
  if (!found || found.type !== "select") return [];
  return (found.options || []).map((o: { v: unknown }) => String(o.v));
}
function safePrice(v: unknown): number {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string") {
    const n = parseFloat(v);
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
}
function slugify(s: string) {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
function csvEscape(v: unknown) {
  const s = v == null ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
function downloadCsv(filename: string, rows: string[][]) {
  const csv = rows.map((r) => r.map(csvEscape).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
/** Tiny CSV parser that handles quotes/commas */
function parseCsv(text: string): string[][] {
  const out: string[][] = [];
  let row: string[] = [];
  let cur = "",
    inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          cur += '"';
          i++;
        } else inQ = false;
      } else cur += c;
    } else {
      if (c === '"') inQ = true;
      else if (c === ",") {
        row.push(cur);
        cur = "";
      } else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(cur);
        cur = "";
        out.push(row);
        row = [];
      } else cur += c;
    }
  }
  row.push(cur);
  out.push(row);
  return out.filter((r) => r.length && r.some((v) => v !== ""));
}

/* image placeholder + helper */
const PLACEHOLDER =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='112' height='112' viewBox='0 0 112 112'>
      <rect x='0' y='0' width='112' height='112' rx='12' fill='#F1F5F9'/>
      <circle cx='56' cy='44' r='18' fill='#E2E8F0'/>
      <rect x='26' y='68' width='60' height='16' rx='8' fill='#E2E8F0'/>
    </svg>`
  );
function mainImage(i?: { images?: string[] }) {
  const u = i?.images?.[0];
  return u && typeof u === "string" && u.length > 0 ? u : PLACEHOLDER;
}

/* ------------------------- types & consts ------------------------- */
type ItemRow = MenuItem & {
  id: string;
  updatedAt?: any;
  updatedBy?: string;
  description?: string;
};
type LibraryImage = { file: string; url: string; slug: string };

const ALL = "ALL";
const ALLERGENS = ["gluten", "eggs", "dairy", "nuts", "peanuts", "soy", "sesame"];

/** Prefer item with image; next by updatedAt; else first. */
function dedupeItems(rows: ItemRow[]): ItemRow[] {
  const bySlug = new Map<string, ItemRow>();
  for (const r of rows) {
    const slug = (r.slug || r.name || "").toString().toLowerCase().trim();
    if (!bySlug.has(slug)) {
      bySlug.set(slug, r);
      continue;
    }
    const cur = bySlug.get(slug)!;
    const curScore = (cur.images?.length ? 2 : 0) + (cur.updatedAt ? 1 : 0);
    const newScore = (r.images?.length ? 2 : 0) + (r.updatedAt ? 1 : 0);
    if (newScore > curScore) bySlug.set(slug, r);
  }
  return Array.from(bySlug.values());
}

/* ------------------------- component ------------------------- */
export default function MenuPage() {
  const db = getFirestore(app);

  const [items, setItems] = useState<ItemRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [previewSelAdd, setPreviewSelAdd] = useState<Record<string, string>>({});

  // UI state
  const [q, setQ] = useState("");
  const [onlyActive, setOnlyActive] = useState<"all" | "active" | "inactive">("all");
  const [cat, setCat] = useState<string>(ALL);
  const [sort, setSort] = useState<"name" | "price" | "category">("name");

  // selection / bulk
  const [selected, setSelected] = useState<Set<string>>(new Set());

  // edit/add state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Partial<ItemRow>>({});
  const [showAdd, setShowAdd] = useState(false);
  const [addDraft, setAddDraft] = useState<Partial<ItemRow>>({
    name: "",
    slug: "",
    category: "",
    basePrice: 0,
    stations: ["Bake"],
    active: true,
    allergens: [],
    modifiers: [],
    description: "",
  });

  // media library (from /public/menu)
  const [library, setLibrary] = useState<LibraryImage[]>([]);
  const [showLibAdd, setShowLibAdd] = useState(false);
  const [showLibEditFor, setShowLibEditFor] = useState<string | null>(null);

  // CSV import
  const importInputRef = useRef<HTMLInputElement>(null);

  /* --------------------- load data once --------------------- */
  useEffect(() => {
    (async () => {
      try {
        const snap = await getDocs(collection(db, "menuItems"));
        const rows = snap.docs.map((d) => {
          const data = d.data() as any;
          return {
            id: d.id,
            name: String(data.name ?? ""),
            slug: String(data.slug ?? slugify(String(data.name ?? ""))),
            category: String(data.category ?? "Uncategorized"),
            basePrice: safePrice(data.basePrice),
            images: data.images || [],
            tags: data.tags || [],
            modifiers: (data.modifiers || []) as MenuModifier[],
            allergens: data.allergens || [],
            leadTimeHours: data.leadTimeHours ?? 0,
            stations: (data.stations || []) as Station[],
            active: data.active ?? true,
            updatedAt: data.updatedAt,
            updatedBy: data.updatedBy,
            description: String(data.description ?? ""),
          } satisfies ItemRow;
        });
        setItems(dedupeItems(rows));
      } catch (e: any) {
        setError(e.message || String(e));
      } finally {
        setLoading(false);
      }
    })();
  }, [db]);

  // load public menu library
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/media/menu");
        const json = await res.json();
        setLibrary(json.items || []);
      } catch {
        /* ignore */
      }
    })();
  }, []);

  /* ------------------------- derived ------------------------ */
  const categories = useMemo(() => {
    const set = new Set<string>([ALL]);
    items.forEach((i) => set.add(i.category || "Uncategorized"));
    return Array.from(set);
  }, [items]);

  const filtered = useMemo(() => {
    const ql = q.trim().toLowerCase();
    let rows = items.filter((i) => {
      if (onlyActive === "active" && !i.active) return false;
      if (onlyActive === "inactive" && i.active) return false;
      if (cat !== ALL && i.category !== cat) return false;
      if (!ql) return true;
      const hay = [i.name, i.slug, i.category, i.description || "", ...(i.tags || [])]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(ql);
    });
    rows = rows.slice().sort((a, b) => {
      if (sort === "name") return (a?.name ?? "").localeCompare(b?.name ?? "");
      if (sort === "category") return (a?.category ?? "").localeCompare(b?.category ?? "");
      return safePrice(a?.basePrice) - safePrice(b?.basePrice);
    });
    return rows;
  }, [items, q, onlyActive, cat, sort]);

  const allSelectedOnPage = filtered.length > 0 && filtered.every((i) => selected.has(i.id));

  /* ----------------------- mutations ------------------------ */
  async function toggleActive(row: ItemRow) {
    const ref = doc(db, "menuItems", row.id);
    await updateDoc(ref, {
      active: !row.active,
      updatedAt: serverTimestamp(),
      updatedBy: "admin",
    });
    setItems((prev) => prev.map((p) => (p.id === row.id ? { ...p, active: !p.active } : p)));
  }

  function startEdit(row: ItemRow) {
    setEditingId(row.id);
    setDraft({ ...row });
  }
  function cancelEdit() {
    setEditingId(null);
    setDraft({});
  }

  async function saveEdit() {
    if (!editingId) return;
    try {
      const ref = doc(db, "menuItems", editingId);
      const payload: Partial<ItemRow> = {
        name: (draft.name || "").toString().trim(),
        slug: slugify(((draft.slug || draft.name || "") as string) || ""),
        category: (draft.category || "Uncategorized").toString(),
        basePrice: safePrice(draft.basePrice),
        images: draft.images || [],
        stations: (draft.stations as Station[]) || ["Bake"],
        allergens: (draft.allergens as string[]) || [],
        modifiers: (draft.modifiers as MenuModifier[]) || [],
        active: !!draft.active,
        description: (draft.description || "").toString(),
        updatedAt: serverTimestamp(),
        updatedBy: "admin",
      };
      await updateDoc(ref, payload as any);
      setItems((prev) => prev.map((p) => (p.id === editingId ? ({ ...p, ...payload } as ItemRow) : p)));
      cancelEdit();
    } catch (e: any) {
      alert(`Save failed: ${e?.message || e}`);
    }
  }

  async function addItem() {
    try {
      const url = (addDraft as any).imageUrl?.toString().trim();
      const name = (addDraft.name || "").toString().trim();
      if (!name) {
        alert("Name is required");
        return;
      }
      const payload: Partial<ItemRow> = {
        name,
        slug: slugify(((addDraft.slug || addDraft.name || "") as string) || ""),
        category: (addDraft.category || "Uncategorized").toString(),
        basePrice: safePrice(addDraft.basePrice),
        images: url ? [url] : [],
        stations: (addDraft.stations as Station[]) || ["Bake"],
        allergens: (addDraft.allergens as string[]) || [],
        modifiers: (addDraft.modifiers as MenuModifier[]) || [],
        active: !!addDraft.active,
        description: (addDraft.description || "").toString(),
        updatedAt: serverTimestamp(),
        updatedBy: "admin",
      };
      const ref = await addDoc(collection(db, "menuItems"), payload as any);
      setItems((prev) => [{ ...(payload as ItemRow), id: ref.id } as ItemRow, ...prev]);
      setShowAdd(false);
      setAddDraft({
        name: "",
        slug: "",
        category: "",
        basePrice: 0,
        stations: ["Bake"],
        active: true,
        allergens: [],
        modifiers: [],
        description: "",
      });
    } catch (e: any) {
      alert(`Add failed: ${e?.message || e}`);
    }
  }

  async function remove(row: ItemRow) {
    if (!confirm(`Delete "${row.name}"?`)) return;
    await deleteDoc(doc(db, "menuItems", row.id));
    setItems((prev) => prev.filter((p) => p.id !== row.id));
    setSelected((prev) => {
      const n = new Set(prev);
      n.delete(row.id);
      return n;
    });
  }

  async function bulkActivate(active: boolean) {
    if (selected.size === 0) return;
    const batch = writeBatch(db);
    selected.forEach((id) =>
      batch.update(doc(db, "menuItems", id), {
        active,
        updatedAt: serverTimestamp(),
        updatedBy: "admin",
      } as any)
    );
    await batch.commit();
    setItems((prev) => prev.map((p) => (selected.has(p.id) ? { ...p, active } : p)));
    setSelected(new Set());
  }
  async function bulkDelete() {
    if (selected.size === 0) return;
    if (!confirm(`Delete ${selected.size} item(s)?`)) return;
    const batch = writeBatch(db);
    selected.forEach((id) => batch.delete(doc(db, "menuItems", id)));
    await batch.commit();
    setItems((prev) => prev.filter((p) => !selected.has(p.id)));
    setSelected(new Set());
  }

  async function duplicateItem(row: ItemRow) {
    const baseName = String(row.name || "Item");
    const baseSlug = slugify(row.slug || baseName);
    const newName = `${baseName} (copy)`;
    const newSlug = `${baseSlug}-copy-${Date.now().toString(36).slice(-4)}`;

    const payload: Partial<ItemRow> = {
      name: newName,
      slug: newSlug,
      category: row.category || "Uncategorized",
      basePrice: safePrice(row.basePrice),
      images: row.images || [],
      stations: (row.stations as Station[]) || ["Bake"],
      allergens: row.allergens || [],
      modifiers: (row.modifiers as MenuModifier[]) || [],
      description: (row as any).description || "",
      active: row.active ?? true,
      updatedAt: serverTimestamp(),
      updatedBy: "admin",
    };

    const ref = await addDoc(collection(db, "menuItems"), payload as any);
    setItems((prev) => [{ ...(payload as ItemRow), id: ref.id } as ItemRow, ...prev]);
  }

  // CSV export/import
  function exportCsv(rows: ItemRow[]) {
    const headers = [
      "name",
      "slug",
      "category",
      "basePrice",
      "stations",
      "allergens",
      "active",
      "imageUrl",
      "description",
    ];
    const body = rows.map((i) => [
      i.name,
      i.slug,
      i.category,
      String(safePrice(i.basePrice)),
      (i.stations || []).join("|"),
      (i.allergens || []).join("|"),
      i.active ? "true" : "false",
      i.images?.[0] || "",
      i.description || "",
    ]);
    downloadCsv("menu_export.csv", [headers, ...body]);
  }
  async function importCsvFile(file: File) {
    const txt = await file.text();
    const rows = parseCsv(txt);
    if (!rows.length) return alert("Empty CSV");
    const [header, ...rest] = rows;
    const idx = (k: string) => header.findIndex((h) => h.trim().toLowerCase() === k);
    const iName = idx("name"),
      iSlug = idx("slug"),
      iCat = idx("category"),
      iPrice = idx("baseprice"),
      iStations = idx("stations"),
      iAllergens = idx("allergens"),
      iActive = idx("active"),
      iImg = idx("imageurl"),
      iDesc = idx("description");
    const batch = writeBatch(db);
    const newItems: ItemRow[] = [];
    for (const r of rest) {
      const name = (r[iName] || "").trim();
      if (!name) continue;
      const img = (r[iImg] || "").trim();
      const payload: any = {
        name,
        slug: slugify((r[iSlug] || name).trim()),
        category: (r[iCat] || "Uncategorized").trim(),
        basePrice: safePrice(r[iPrice]),
        stations: (r[iStations] || "").split("|").filter(Boolean) as Station[],
        allergens: (r[iAllergens] || "").split("|").filter(Boolean),
        active: String(r[iActive] || "").toLowerCase() !== "false",
        images: img.length ? [img] : [],
        description: (r[iDesc] || "").trim(),
        updatedAt: serverTimestamp(),
        updatedBy: "admin",
      };
      const newRef = doc(collection(db, "menuItems"));
      batch.set(newRef, payload);
      newItems.push({ id: newRef.id, ...payload });
    }
    await batch.commit();
    setItems((prev) => [...newItems, ...prev]);
    alert(`Imported ${newItems.length} item(s).`);
  }

  // Auto-link by slug from /public/menu
  async function autoLinkBySlug() {
    try {
      const res = await fetch("/api/media/menu");
      const json = await res.json();
      const libraryList: LibraryImage[] = json.items || library;
      const lib = libraryList.length ? libraryList : library;

      if (!lib.length) {
        alert("No images in /public/menu");
        return;
      }
      const map = new Map(lib.map((i) => [i.slug, i.url]));
      const matches = items.filter((i) => {
        const key = (i.slug || slugify(i.name || "")).toLowerCase();
        return !i.images?.[0] && map.has(key);
      });
      if (!matches.length) {
        alert("No matches found");
        return;
      }
      const batch = writeBatch(db);
      matches.forEach((i) =>
        batch.update(doc(db, "menuItems", i.id), {
          images: [map.get((i.slug || slugify(i.name || "")).toLowerCase())!],
          updatedAt: serverTimestamp(),
          updatedBy: "admin",
        } as any)
      );
      await batch.commit();
      setItems((prev) =>
        prev.map((p) => {
          const key = (p.slug || slugify(p.name || "")).toLowerCase();
          const url = map.get(key);
          return !p.images?.[0] && url ? { ...p, images: [url] } : p;
        })
      );
      alert(`Linked ${matches.length} image(s).`);
    } catch (e: any) {
      alert(`Auto-link failed: ${e?.message || e}`);
    }
  }

  /* ------------------------- render ------------------------- */
  const importButton = (
    <>
      <button
        className="text-xs rounded border px-2 py-1"
        onClick={() => importInputRef.current?.click()}
      >
        Import CSV
      </button>
      <input
        ref={importInputRef}
        type="file"
        accept=".csv"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) importCsvFile(f);
          if (importInputRef.current) importInputRef.current.value = "";
        }}
      />
    </>
  );

  return (
    <main>
      {/* sticky tools bar */}
      <div className="sticky top-0 z-10 -mx-2 mb-4 bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/70 px-2 py-2 border-b">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-xl font-medium mr-auto">Menu</h2>

          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, tag, category, description…"
            className="h-9 w-56 rounded border px-3 text-sm"
          />

          <select
            value={onlyActive}
            onChange={(e) => setOnlyActive(e.target.value as any)}
            className="h-9 rounded border px-2 text-sm"
          >
            <option value="all">All</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>

          <select
            value={cat}
            onChange={(e) => setCat(e.target.value)}
            className="h-9 rounded border px-2 text-sm"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as any)}
            className="h-9 rounded border px-2 text-sm"
          >
            <option value="name">Sort: Name</option>
            <option value="price">Sort: Price</option>
            <option value="category">Sort: Category</option>
          </select>

          <button
            className="text-xs rounded border px-2 py-1"
            onClick={() => {
              const allIds = filtered.map((i) => i.id);
              setSelected((s) => {
                const n = new Set(s);
                if (allSelectedOnPage) allIds.forEach((id) => n.delete(id));
                else allIds.forEach((id) => n.add(id));
                return n;
              });
            }}
          >
            {allSelectedOnPage ? "Unselect Page" : "Select Page"}
          </button>

          <button className="text-xs rounded border px-2 py-1" onClick={() => bulkActivate(true)}>
            Activate
          </button>
          <button className="text-xs rounded border px-2 py-1" onClick={() => bulkActivate(false)}>
            Deactivate
          </button>
          <button
            className="text-xs rounded border px-2 py-1 text-rose-700 border-rose-300"
            onClick={bulkDelete}
          >
            Delete
          </button>

          <button className="text-xs rounded border px-2 py-1" onClick={() => exportCsv(filtered)}>
            Export CSV
          </button>
          {importButton}

          <button className="text-xs rounded border px-2 py-1" onClick={autoLinkBySlug}>
            Auto-link images by slug
          </button>

          <button onClick={() => setShowAdd(true)} className="rounded bg-black text-white text-sm px-3 py-2">
            + Add
          </button>
        </div>
      </div>

      {error && <div className="text-sm text-rose-700 mb-3">Error: {error}</div>}

      {/* Add sheet (unchanged logic) */}
      {showAdd && (
        <div className="mb-4 rounded-lg border p-3 space-y-2 bg-zinc-50">
          <div className="text-sm font-medium">Add item</div>
          <div className="grid grid-cols-1 md:grid-cols-6 gap-2 text-sm">
            <input
              className="col-span-2 h-9 rounded border px-2"
              placeholder="Name"
              value={addDraft.name as any}
              onChange={(e) => setAddDraft((d: Partial<ItemRow>) => ({ ...d, name: e.target.value }))}
            />
            <input
              className="col-span-2 h-9 rounded border px-2"
              placeholder="Category"
              value={addDraft.category as any}
              onChange={(e) => setAddDraft((d: Partial<ItemRow>) => ({ ...d, category: e.target.value }))}
            />
            <input
              type="number"
              step="0.01"
              className="h-9 rounded border px-2"
              placeholder="Price"
              value={Number(addDraft.basePrice ?? 0)}
              onChange={(e) => setAddDraft((d: Partial<ItemRow>) => ({ ...d, basePrice: safePrice(e.target.value) }))}
            />
            {/* Image URL + Library picker */}
            <input
              className="col-span-2 h-9 rounded border px-2"
              placeholder="Image URL (https://... or /menu/file.jpg)"
              value={(addDraft as any).imageUrl || ""}
              onChange={(e) => setAddDraft((d: Partial<ItemRow>) => ({ ...d, imageUrl: e.target.value }))}
            />

            <button type="button" className="text-xs rounded border px-2 py-1" onClick={() => setShowLibAdd((v) => !v)}>
              {showLibAdd ? "Hide Library" : "Pick from Library"}
            </button>
          </div>

          {showLibAdd && <LibraryGrid library={library} onPick={(url) => setAddDraft((d: Partial<ItemRow>) => ({ ...d, imageUrl: url }))} />}

          {/* Allergens */}
          <div className="text-xs opacity-70">Allergens</div>
          <div className="flex flex-wrap gap-2">
            {ALLERGENS.map((a) => {
              const list = (addDraft.allergens as string[]) || [];
              const on = list.includes(a);
              return (
                <button
                  key={a}
                  type="button"
                  className={clsx("text-xs px-2 py-1 rounded border", on && "bg-rose-50 border-rose-300 text-rose-700")}
                  onClick={() => {
                    const next = new Set(list);
                    on ? next.delete(a) : next.add(a);
                    setAddDraft((d: Partial<ItemRow>) => ({ ...d, allergens: Array.from(next) }));
                  }}
                >
                  {a}
                </button>
              );
            })}
          </div>

          {/* Modifiers (simple editor) */}
          <ModifierEditor
            modifiers={(addDraft.modifiers as MenuModifier[]) || []}
            onChange={(mods) => setAddDraft((d: Partial<ItemRow>) => ({ ...d, modifiers: mods }))}
          />

          {/* Optional description */}
          <div className="text-xs opacity-70">Description</div>
          <textarea
            value={(addDraft.description as any) || ""}
            onChange={(e) => setAddDraft((d: Partial<ItemRow>) => ({ ...d, description: e.target.value }))}
            className="w-full h-20 rounded border p-2 text-sm"
            placeholder="Short description shown to customers…"
          />

          {/* ---- Live Price Preview (ADD) ---- */}
          {(() => {
            const sizeOpts = modOptions(addDraft.modifiers as any, "size");
            const weightOpts = modOptions(addDraft.modifiers as any, "weight");
            const previewPrice = priceWithModifiers(safePrice(addDraft.basePrice), previewSelAdd, (addDraft.modifiers as any) || []);
            return (
              <div className="mt-2 space-y-2">
                {sizeOpts.length > 0 && (
                  <div className="flex items-center gap-2">
                    <span className="text-xs opacity-70 w-12">Size</span>
                    <div className="flex flex-wrap gap-2">
                      {sizeOpts.map((s) => (
                        <button
                          key={s}
                          type="button"
                          className={clsx("text-xs px-2 py-1 rounded border", previewSelAdd.size === s && "bg-emerald-50 border-emerald-300 text-emerald-800")}
                          onClick={() => setPreviewSelAdd((prev) => ({ ...prev, size: s }))}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {weightOpts.length > 0 && (
                  <div className="flex items-center gap-2">
                    <span className="text-xs opacity-70 w-12">Weight</span>
                    <div className="flex flex-wrap gap-2">
                      {weightOpts.map((w) => (
                        <button
                          key={w}
                          type="button"
                          className={clsx("text-xs px-2 py-1 rounded border", previewSelAdd.weight === w && "bg-emerald-50 border-emerald-300 text-emerald-800")}
                          onClick={() => setPreviewSelAdd((prev) => ({ ...prev, weight: w }))}
                        >
                          {w}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="text-sm">
                  <span className="opacity-70">Preview price:</span>{" "}
                  <span className="font-semibold">${previewPrice.toFixed(2)}</span>
                </div>
              </div>
            );
          })()}

          <div className="flex gap-2">
            <button onClick={addItem} className="rounded bg-black text-white text-sm px-3 py-2">
              Save
            </button>
            <button onClick={() => setShowAdd(false)} className="rounded border text-sm px-3 py-2">
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* List → grid cards */}
      {loading ? (
        <div>Loading…</div>
      ) : filtered.length === 0 ? (
        <div className="text-sm opacity-70">No items match.</div>
      ) : (
        <ul className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {filtered.map((it) =>
            editingId === it.id ? (
              <EditRow
                key={it.id}
                draft={draft}
                setDraft={setDraft}
                library={library}
                showLibEditFor={showLibEditFor}
                setShowLibEditFor={setShowLibEditFor}
                saveEdit={saveEdit}
                cancelEdit={cancelEdit}
                editingId={editingId}
              />
            ) : (
              <li key={it.id} className="border rounded-xl p-3 flex gap-3">
                {/* image */}
                <div className="shrink-0">
                  <img src={mainImage(it)} alt="" className="h-28 w-28 object-cover rounded-lg border bg-white" />
                </div>

                {/* content */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-medium truncate">{it.name}</div>
                      <div className="text-xs opacity-60">
                        {it.category} • ${safePrice(it.basePrice).toFixed(2)}
                      </div>
                    </div>

                    <button
                      onClick={() => toggleActive(it)}
                      className={clsx(
                        "text-[11px] px-2 py-0.5 rounded-full border shrink-0",
                        it.active ? "bg-green-600 text-white border-green-600" : "bg-white"
                      )}
                      title="Toggle Active"
                    >
                      {it.active ? "Active" : "Inactive"}
                    </button>
                  </div>

                  {it.description && <div className="text-xs opacity-70 mt-1 line-clamp-2">{it.description}</div>}

                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {(it.stations || []).map((s: Station) => (
                      <span key={s} className="text-[11px] px-2 py-0.5 rounded-full border">
                        {s}
                      </span>
                    ))}
                    {(it.allergens || []).map((a: string) => (
                      <span key={a} className="text-[11px] px-2 py-0.5 rounded-full border border-rose-300 text-rose-700">
                        {a}
                      </span>
                    ))}
                  </div>

                  <div className="mt-2 flex flex-wrap gap-2">
                    <button onClick={() => startEdit(it)} className="text-xs px-2 py-1 rounded border">
                      Edit
                    </button>
                    <button onClick={() => duplicateItem(it)} className="text-xs px-2 py-1 rounded border">
                      Duplicate
                    </button>
                    <button
                      onClick={() => remove(it)}
                      className="text-xs px-2 py-1 rounded border text-rose-700 border-rose-300"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </li>
            )
          )}
        </ul>
      )}
    </main>
  );
}

/* ---------- subcomponents ---------- */

function LibraryGrid({
  library,
  onPick,
}: {
  library: LibraryImage[];
  onPick: (url: string) => void;
}) {
  return (
    <div className="mt-2 grid grid-cols-4 gap-2">
      {library.map((img) => (
        <button key={img.file} type="button" className="rounded border p-1" onClick={() => onPick(img.url)}>
          <img src={img.url} alt="" className="h-16 w-full object-cover rounded" />
          <div className="text-[11px] mt-1 truncate">{img.file}</div>
        </button>
      ))}
    </div>
  );
}

function ModifierEditor({
  modifiers,
  onChange,
}: {
  modifiers: MenuModifier[];
  onChange: (mods: MenuModifier[]) => void;
}) {
  const mods = modifiers || [];
  return (
    <div className="space-y-2">
      {mods.map((m: any, idx: number) => (
        <div key={idx} className="rounded border p-2">
          <div className="text-xs font-medium">id: {m.id}</div>
          <div className="text-xs">type: {m.type}</div>
          <div className="mt-1 space-y-1">
            {(m.options || []).map((o: any, i: number) => (
              <div key={i} className="flex gap-2 text-xs">
                <input
                  className="h-7 rounded border px-2"
                  placeholder="value"
                  value={o.v}
                  onChange={(e) => {
                    const next = [...mods] as any[];
                    next[idx].options[i].v = e.target.value;
                    onChange(next as any);
                  }}
                />
                <input
                  type="number"
                  step="0.01"
                  className="h-7 rounded border px-2"
                  placeholder="delta"
                  value={o.delta ?? 0}
                  onChange={(e) => {
                    const next = [...mods] as any[];
                    next[idx].options[i].delta = safePrice(e.target.value);
                    onChange(next as any);
                  }}
                />
              </div>
            ))}
          </div>
          <div className="mt-2 flex gap-2">
            <button
              className="text-xs rounded border px-2 py-1"
              onClick={() => {
                const next = [...mods] as any[];
                (next[idx].options ||= []).push({ v: "", delta: 0 });
                onChange(next as any);
              }}
            >
              + Option
            </button>
            <button
              className="text-xs rounded border px-2 py-1 text-rose-700 border-rose-300"
              onClick={() => {
                const next = [...mods] as any[];
                next.splice(idx, 1);
                onChange(next as any);
              }}
            >
              Remove Modifier
            </button>
          </div>
        </div>
      ))}
      <button
        className="text-xs rounded border px-2 py-1"
        onClick={() =>
          onChange([
            ...mods,
            {
              id: "size",
              type: "select",
              options: [{ v: "", delta: 0 }],
            } as any,
          ])
        }
      >
        + Add Select Modifier
      </button>
    </div>
  );
}

function EditRow({
  draft,
  setDraft,
  library,
  showLibEditFor,
  setShowLibEditFor,
  saveEdit,
  cancelEdit,
  editingId,
}: {
  draft: Partial<ItemRow>;
  setDraft: (fn: (d: Partial<ItemRow>) => Partial<ItemRow>) => void;
  library: LibraryImage[];
  showLibEditFor: string | null;
  setShowLibEditFor: (v: string | null) => void;
  saveEdit: () => void;
  cancelEdit: () => void;
  editingId: string | null;
}) {
  const [previewSel, setPreviewSel] = useState<Record<string, string>>({});
  const sizeOpts = useMemo(() => modOptions(draft.modifiers as any, "size"), [draft.modifiers]);
  const weightOpts = useMemo(() => modOptions(draft.modifiers as any, "weight"), [draft.modifiers]);
  const previewPrice = useMemo(
    () => priceWithModifiers(safePrice(draft.basePrice), previewSel, (draft.modifiers as any) || []),
    [draft.basePrice, draft.modifiers, previewSel]
  );

  return (
    <li className="border rounded-xl p-3">
      <div className="flex items-center justify-between mb-2">
        <div className="font-medium">Edit Item</div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-6 gap-2 text-sm">
        <input
          className="col-span-2 h-9 rounded border px-2"
          value={(draft.name as any) ?? ""}
          onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
          placeholder="Name"
        />
        <input
          className="col-span-2 h-9 rounded border px-2"
          value={(draft.category as any) ?? ""}
          onChange={(e) => setDraft((d) => ({ ...d, category: e.target.value }))}
          placeholder="Category"
        />
        <input
          type="number"
          step="0.01"
          className="h-9 rounded border px-2"
          value={Number(draft.basePrice ?? 0)}
          onChange={(e) => setDraft((d) => ({ ...d, basePrice: safePrice(e.target.value) }))}
          placeholder="Price"
        />
        {/* Edit image URL */}
        <input
          className="col-span-2 h-9 rounded border px-2"
          placeholder="Image URL (https://... or /menu/file.jpg)"
          value={(draft.images?.[0] as any) ?? ""}
          onChange={(e) => setDraft((d) => ({ ...d, images: e.target.value ? [e.target.value] : [] }))}
        />

        <button
          type="button"
          className="text-xs rounded border px-2 py-1"
          onClick={() => setShowLibEditFor(showLibEditFor === editingId ? null : editingId ?? null)}
        >
          {showLibEditFor === editingId ? "Hide Library" : "Pick from Library"}
        </button>

        {showLibEditFor === editingId && (
          <div className="col-span-6 mt-2 grid grid-cols-4 gap-2">
            {library.map((img) => (
              <button
                key={img.file}
                type="button"
                className="rounded border p-1"
                onClick={() => {
                  setDraft((d) => ({ ...d, images: [img.url] }));
                  setShowLibEditFor(null);
                }}
              >
                <img src={img.url} alt="" className="h-16 w-full object-cover rounded" />
                <div className="text-[11px] mt-1 truncate">{img.file}</div>
              </button>
            ))}
          </div>
        )}

        <div className="flex items-center gap-2">
          {(["Bake", "Finish", "Cold", "Drinks", "Packing"] as Station[]).map((s) => {
            const list = (draft.stations as Station[]) || [];
            const checked = list.includes(s);
            return (
              <label key={s} className="flex items-center gap-1">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => {
                    const next = new Set(list);
                    e.target.checked ? next.add(s) : next.delete(s);
                    setDraft((d) => ({ ...d, stations: Array.from(next) }));
                  }}
                />
                <span className="text-xs">{s}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Allergens & modifiers */}
      <div className="mt-2">
        <div className="text-xs opacity-70 mb-1">Allergens</div>
        <div className="flex flex-wrap gap-2">
          {ALLERGENS.map((a) => {
            const list = (draft.allergens as string[]) || [];
            const on = list.includes(a);
            return (
              <button
                key={a}
                type="button"
                className={clsx("text-xs px-2 py-1 rounded border", on && "bg-rose-50 border-rose-300 text-rose-700")}
                onClick={() => {
                  const next = new Set(list);
                  on ? next.delete(a) : next.add(a);
                  setDraft((d) => ({ ...d, allergens: Array.from(next) }));
                }}
              >
                {a}
              </button>
            );
          })}
        </div>

        <div className="mt-3 text-xs opacity-70 mb-1">Modifiers</div>
        <ModifierEditor modifiers={(draft.modifiers as MenuModifier[]) || []} onChange={(mods) => setDraft((d) => ({ ...d, modifiers: mods }))} />

        {/* Optional description */}
        <div className="text-xs opacity-70 mt-3">Description</div>
        <textarea
          value={(draft.description as any) || ""}
          onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
          className="w-full h-20 rounded border p-2 text-sm"
          placeholder="Short description shown to customers…"
        />
      </div>

      {/* ---- Live Price Preview (EDIT) ---- */}
      <div className="mt-2 space-y-2">
        {sizeOpts.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-xs opacity-70 w-12">Size</span>
            <div className="flex flex-wrap gap-2">
              {sizeOpts.map((s) => (
                <button
                  key={s}
                  type="button"
                  className={clsx("text-xs px-2 py-1 rounded border", previewSel.size === s && "bg-emerald-50 border-emerald-300 text-emerald-800")}
                  onClick={() => setPreviewSel((prev) => ({ ...prev, size: s }))}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {weightOpts.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-xs opacity-70 w-12">Weight</span>
            <div className="flex flex-wrap gap-2">
              {weightOpts.map((w) => (
                <button
                  key={w}
                  type="button"
                  className={clsx("text-xs px-2 py-1 rounded border", previewSel.weight === w && "bg-emerald-50 border-emerald-300 text-emerald-800")}
                  onClick={() => setPreviewSel((prev) => ({ ...prev, weight: w }))}
                >
                  {w}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="text-sm">
          <span className="opacity-70">Preview price:</span>{" "}
          <span className="font-semibold">${previewPrice.toFixed(2)}</span>
        </div>
      </div>

      <div className="mt-3 flex gap-2">
        <button onClick={saveEdit} className="rounded bg-black text-white text-sm px-3 py-2">
          Save
        </button>
        <button onClick={cancelEdit} className="rounded border text-sm px-3 py-2">
          Cancel
        </button>
      </div>
    </li>
  );
}