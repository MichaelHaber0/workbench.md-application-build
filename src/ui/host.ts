/** Storage and file dialogs. The desktop shell offers a small checked bridge. In a browser the same calls use local browser storage. */
export interface Entry { id: string; name: string; at: number; size: number; source?: string; kind?: string }
export interface News { version: string; state: 'slow' | 'none' | 'latest' | 'loading' | 'ready' | 'offline' | 'failed' | 'broken' | 'off'; next: string; from: string; notes: string[]; on: boolean }
export interface Picked { name: string; data: ArrayBuffer }
export interface Host {
  desktop: boolean; info(): Promise<Record<string, string>>; get(key: string): Promise<string | null>; put(key: string, text: string): Promise<void>;
  list(): Promise<Entry[]>; load(id: string): Promise<{ text: string; tag: string; recovered?: string } | null>; save(id: string, text: string, tag: string | null): Promise<{ tag: string } | { conflict: true }>; remove(id: string): Promise<void>; backups(id: string): Promise<{ n: number; at: number }[]>; backup(id: string, n: number): Promise<string | null>;
  open(kind: keyof typeof KINDS): Promise<Picked | null>; saveAs(name: string, data: string | Uint8Array, kind: keyof typeof KINDS): Promise<string | null>;
  /** Reads one public page. Only the desktop program can. */ read?(url: string, as?: 'text' | 'bytes'): Promise<import('../import/providers').Got>; stopReading?(): Promise<void>;
  /** What the last look for a newer version found. Only the desktop program updates itself. */ news?(): Promise<News>; updates?(on: boolean): Promise<void>;
  /** The desktop shell waits for this before it closes the window. */ onClose?(f: () => Promise<void>): void;
}
export const KINDS = { project: ['workbench.json', 'json'], pack: ['json'], mesh: ['glb', 'stl', 'obj', 'step', 'stp', 'iges', 'igs'], evidence: ['pdf', 'png', 'jpg', 'jpeg', 'webp', 'csv', 'tsv', 'txt', 'html', 'htm'], tech: ['json'], glb: ['glb'], stl: ['stl'], csv: ['csv'], png: ['png'], html: ['html'], svg: ['svg'], cir: ['cir', 'txt'] };
declare global { interface Window { workbench?: Host } }
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36) + s.length.toString(36); };
const nameOf = (t: string) => { try { const j = JSON.parse(t); return { name: String(j.name ?? 'Untitled'), source: j.prov?.source as string | undefined, kind: j.kind as string | undefined }; } catch { return { name: 'Damaged project', source: undefined, kind: undefined }; } };
function browser(): Host {
  let dbp: Promise<IDBDatabase> | null = null; const db = () => (dbp ??= new Promise((ok, no) => { const q = indexedDB.open('workbench', 1); q.onupgradeneeded = () => { q.result.createObjectStore('projects'); q.result.createObjectStore('meta'); }; q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }));
  const tx = async <T,>(store: string, mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction(store, mode), q = f(t.objectStore(store)); t.oncomplete = () => ok(q.result); t.onerror = () => no(t.error); t.onabort = () => no(t.error); }); };
  interface Row { text: string; at: number; old: { text: string; at: number }[] }
  return {
    desktop: false, info: async () => ({ shell: 'Browser', agent: navigator.userAgent }), get: async k => (await tx<string | undefined>('meta', 'readonly', s => s.get(k))) ?? null, put: async (k, t) => { await tx('meta', 'readwrite', s => s.put(t, k)); },
    list: async () => { const ks = (await tx('projects', 'readonly', s => s.getAllKeys())) as string[], vs = (await tx('projects', 'readonly', s => s.getAll())) as Row[]; return ks.map((id, i) => ({ id, at: vs[i].at, size: vs[i].text.length, ...nameOf(vs[i].text) })).sort((a, b) => b.at - a.at); },
    load: async id => { const r = await tx<Row | undefined>('projects', 'readonly', s => s.get(id)); return r ? { text: r.text, tag: hash(r.text) } : null; },
    save: async (id, text, tag) => { const o = await tx<Row | undefined>('projects', 'readonly', s => s.get(id)); if (o && tag !== null && hash(o.text) !== tag) return { conflict: true }; const old = o && (!o.old[0] || o.at - o.old[0].at > 60e3) ? [{ text: o.text, at: o.at }, ...o.old].slice(0, 5) : o?.old ?? []; await tx('projects', 'readwrite', s => s.put({ text, at: Date.now(), old } satisfies Row, id)); return { tag: hash(text) }; },
    remove: async id => { await tx('projects', 'readwrite', s => s.delete(id)); }, backups: async id => ((await tx<Row | undefined>('projects', 'readonly', s => s.get(id)))?.old ?? []).map((b, n) => ({ n, at: b.at })), backup: async (id, n) => (await tx<Row | undefined>('projects', 'readonly', s => s.get(id)))?.old[n]?.text ?? null,
    open: kind => new Promise(ok => { const i = document.createElement('input'); i.type = 'file'; i.accept = KINDS[kind].map(x => '.' + x).join(','); i.style.display = 'none'; i.id = 'wb-file'; document.body.append(i); i.onchange = async () => { const f = i.files?.[0]; i.remove(); ok(f ? { name: f.name, data: await f.arrayBuffer() } : null); }; i.oncancel = () => { i.remove(); ok(null); }; i.click(); }),
    saveAs: async (name, data, _k) => { void _k; const u = URL.createObjectURL(new Blob([data as BlobPart])), a = document.createElement('a'); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); return name; },
  };
}
export const host: Host = window.workbench ?? browser();
