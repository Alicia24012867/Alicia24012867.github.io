export type Keepsake = {
  kind: 'Line' | 'Post' | 'Note' | 'Photo';
  title: string;
  detail?: string;
  href?: string;
  image?: string;
};
export const collectionKey = 'alicia-pressed-flowers-v1';
export const identity = (item: Keepsake) => item.href ?? item.title;
export function toggle(items: Keepsake[], item: Keepsake) {
  const rest = items.filter((other) => identity(item) !== identity(other));
  return rest.length < items.length ? rest : [item, ...items];
}

// Only allow local destinations, even if browser storage has been edited.
function isEntry(value: unknown): value is Keepsake {
  if (!value || typeof value !== 'object') return false;
  const { title, detail, href, kind, image } = value as Keepsake;
  return (
    typeof title === 'string' &&
    (detail === undefined || typeof detail === 'string') &&
    (kind === 'Line'
      ? href === undefined
      : ['Photo', 'Post', 'Note'].includes(kind) &&
        typeof href === 'string' &&
        /^\/(blog|notes)\//.test(href)) &&
    (image === undefined || (typeof image === 'string' && /^\/[^/\\\s]/.test(image)))
  );
}
export function readCollection(raw: string | null): Keepsake[] {
  const value = JSON.parse(raw ?? '[]');
  if (!Array.isArray(value) || !value.every(isEntry)) throw new Error('Invalid journal');
  return value;
}
