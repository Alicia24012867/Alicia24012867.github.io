/** Where each PDF's last page and zoom level are kept in this browser. */
export const docProgressKey = 'alicia-doc-place';

export interface DocPlace {
  page: number;
  zoom?: number;
  savedAt: number;
}

const maxEntries = 20;

export function readDocPlaces(
  storage: Pick<Storage, 'getItem'> | undefined,
): Record<string, DocPlace> {
  if (!storage) return {};
  try {
    const raw = JSON.parse(storage.getItem(docProgressKey) ?? 'null');
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    const out: Record<string, DocPlace> = {};
    for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
      if (!value || typeof value !== 'object') continue;
      const record = value as Record<string, unknown>;
      const page = typeof record.page === 'number' ? Math.trunc(record.page) : 0;
      const zoom =
        typeof record.zoom === 'number' && Number.isFinite(record.zoom) ? record.zoom : undefined;
      const savedAt = typeof record.savedAt === 'number' ? record.savedAt : 0;
      if (page >= 1) out[key] = { page, ...(zoom && zoom !== 1 ? { zoom } : {}), savedAt };
    }
    return out;
  } catch {
    return {};
  }
}

/** Saves or forgets the reader's place in `key`; forgets when at page 1 (default zoom) or finished. */
export function writeDocPlace(
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | undefined,
  key: string,
  page: number,
  totalPages: number,
  zoom = 1,
  now = Date.now(),
) {
  if (!storage) return;
  const all = readDocPlaces(storage);
  const roundedZoom = Math.round(zoom * 100) / 100;
  const atStart = page <= 1 && roundedZoom === 1;
  const finished = totalPages > 1 && page >= totalPages;
  if (atStart || finished) {
    delete all[key];
  } else {
    all[key] = {
      page: Math.max(1, Math.min(totalPages, Math.trunc(page))),
      ...(roundedZoom !== 1 ? { zoom: roundedZoom } : {}),
      savedAt: now,
    };
  }
  const entries = Object.entries(all)
    .sort(([, a], [, b]) => b.savedAt - a.savedAt)
    .slice(0, maxEntries);
  try {
    if (entries.length)
      storage.setItem(docProgressKey, JSON.stringify(Object.fromEntries(entries)));
    else storage.removeItem(docProgressKey);
  } catch {
    /* Without storage, reading works normally without saving place. */
  }
}
