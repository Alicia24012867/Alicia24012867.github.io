export function readingPath(pdf: string) {
  const match = /^(\/(?:[^/]+\/)*([^/]+)\/)\2\.pdf(#.*)?$/.exec(pdf);
  if (match) return match[1] + 'read/' + (match[3] ?? '');
}

export function pageNumber(hash: string) {
  const page = Number(/^#page=(\d+)(?:&|$)/.exec(hash)?.[1]);
  return Number.isSafeInteger(page) && page > 0 ? page : 1;
}

export function amount(bytes: number, total: number) {
  const mb = (n: number) => (n / 1_000_000).toFixed(1);
  return `${mb(bytes)} of ${mb(total)} MB`;
}

export function canRead() {
  return (
    navigator.pdfViewerEnabled &&
    !CSS.supports('-webkit-touch-callout', 'none') &&
    matchMedia('(hover: hover) and (pointer: fine)').matches
  );
}

// A press can start the stream before the reading page has somewhere to show its progress.
class Pdf {
  path: string;
  controller = new AbortController();
  bytes = 0;
  progress?: () => void;
  ready: Promise<Blob | undefined>;

  constructor(path: string) {
    this.path = path;
    this.ready = this.download()
      .catch(() => undefined)
      .then((blob) => {
        // What failed is fetched anew the next time.
        if (!blob && last === this) last = undefined;
        return blob;
      });
  }

  async download() {
    const response = await fetch(this.path, { signal: this.controller.signal });
    if (!response.ok || !response.body) return;
    const stream = response.body.getReader();
    const chunks = [];
    for (;;) {
      const { done, value } = await stream.read();
      if (done) break;
      chunks.push(value);
      this.bytes += value.byteLength;
      this.progress?.();
    }
    if (this.bytes) return new Blob(chunks, { type: 'application/pdf' });
  }
}

let last: Pdf | undefined;

export function openPdf(path: string) {
  if (last?.path !== path) {
    last?.controller.abort();
    last = new Pdf(path);
  }
  return last;
}

export function leavePdf() {
  last?.controller.abort();
  last = undefined;
}
