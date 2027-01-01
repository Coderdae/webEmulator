// Saved machines, kept in this browser (IndexedDB), gzipped.
const open = () => new Promise((ok, no) => {
  const r = indexedDB.open("retro-machines", 2);
  r.onupgradeneeded = () => {
    for (const s of ["states", "disks"]) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s);
  };
  r.onsuccess = () => ok(r.result);
  r.onerror = () => no(r.error);
});

async function tx(mode, run, store = "states") {
  const db = await open();
  try {
    return await new Promise((ok, no) => {
      const t = db.transaction(store, mode);
      const req = run(t.objectStore(store));
      t.oncomplete = () => ok(req.result);
      t.onerror = t.onabort = () => no(t.error || req.error);
    });
  } finally { db.close(); }
}

const pipe = (data, stream) => new Response(new Blob([data]).stream().pipeThrough(stream));

export const savedIds = async () => {
  try { return new Set(await tx("readonly", s => s.getAllKeys())); } catch { return new Set(); }
};
export async function saveState(id, buffer) {
  const blob = typeof CompressionStream === "undefined"
    ? { raw: buffer } : { gz: await pipe(buffer, new CompressionStream("gzip")).arrayBuffer() };
  await tx("readwrite", s => s.put(blob, id));
}
export async function loadState(id) {
  const rec = await tx("readonly", s => s.get(id));
  if (!rec) return null;
  return rec.raw || pipe(rec.gz, new DecompressionStream("gzip")).arrayBuffer();
}
export const dropState = id => tx("readwrite", s => s.delete(id));

// Disks the user installed themselves.
export const installedIds = async () => {
  try { return new Set(await tx("readonly", s => s.getAllKeys(), "disks")); } catch { return new Set(); }
};
export const putDisk = (id, buffer) => tx("readwrite", s => s.put(buffer, id), "disks");
export const getDisk = id => tx("readonly", s => s.get(id), "disks");
export const dropDisk = id => tx("readwrite", s => s.delete(id), "disks");
