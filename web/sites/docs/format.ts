/** Whether a document was changed on a later calendar day than it was dated. */
export function updatedLater(date: string, updated: string) {
  return Boolean(updated && updated.slice(0, 10) !== date.slice(0, 10));
}

export const pageCount = (pages: number) => (pages === 1 ? '1 page' : `${pages} pages`);

/** Human-readable decimal size, matching what browsers and macOS report ("51 KB", "1.2 MB"). */
export function fileSize(bytes: number) {
  if (bytes < 1000) return `${bytes} B`;
  if (bytes < 999_500) return `${Math.round(bytes / 1000)} KB`;
  return `${(bytes / 1_000_000).toFixed(1).replace(/\.0$/, '')} MB`;
}

export function amount(bytes: number, total: number) {
  const mb = (n: number) => (n / 1_000_000).toFixed(1);
  return `${mb(bytes)} of ${mb(total)} MB`;
}
