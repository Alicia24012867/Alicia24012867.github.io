import type { PageViewport } from 'pdfjs-dist';

export function address(hash: string, pages: number) {
  try {
    const match = /^#page=(\d+)(?:&y=(\d+))?$/.exec(decodeURIComponent(hash));
    if (match)
      return { page: Math.max(1, Math.min(pages, Number(match[1]))), y: Number(match[2]) || 0 };
  } catch {
    // An incomplete escape is not a page address.
  }
}

/** Bookmarks and links use the same point on the turned, trimmed page. */
export function height(
  view: PageViewport,
  kind: string,
  values: number[],
  box: { top: number; height: number },
) {
  const [left, bottom, right, top] = values;
  const x = kind === 'FitR' && view.rotation === 270 ? right : left;
  const up = { XYZ: bottom, FitH: left, FitBH: left, FitR: view.rotation === 180 ? bottom : top }[
    kind
  ];
  const across = view.rotation % 180 !== 0;
  if (
    across
      ? !['XYZ', 'FitR', 'FitV', 'FitBV'].includes(kind) || !Number.isFinite(x)
      : !Number.isFinite(up)
  )
    return;
  const y = Math.round(view.convertToViewportPoint(x ?? 0, up ?? 0)[1]);
  return y > box.top + 48 && y < box.top + box.height ? y : undefined;
}
