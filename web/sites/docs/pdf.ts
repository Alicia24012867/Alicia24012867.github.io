import type { PDFDocumentLoadingTask, PDFDocumentProxy } from 'pdfjs-dist';
import engineUrl from 'pdfjs-dist/legacy/build/pdf.min.mjs?url';
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import { InkCanvasFactory } from './ink';

export type Engine = typeof import('pdfjs-dist');

let engine: Promise<Engine> | undefined;

/** PDF.js, as a file of its own that only reading needs. */
export function loadEngine() {
  return (engine ??= import(/* @vite-ignore */ engineUrl).then(
    (library: Engine) => {
      library.GlobalWorkerOptions.workerSrc = workerUrl;
      return library;
    },
    (error) => {
      engine = undefined;
      throw error;
    },
  ));
}

/** A PDF that can be read while it still arrives. A press on its link starts it. */
class Pdf {
  path: string;
  bytes = 0;
  progress?: () => void;
  ready: Promise<PDFDocumentProxy | undefined>;
  private controller = new AbortController();
  private task?: PDFDocumentLoadingTask;

  constructor(path: string) {
    this.path = path;
    this.ready = this.open().catch(() => {
      // What failed is fetched anew the next time.
      if (last === this) leavePdf();
      return undefined;
    });
  }

  private async open() {
    const { signal } = this.controller;
    const library = loadEngine();
    const response = await fetch(this.path, { signal });
    const length = Number(response.headers.get('content-length'));
    if (!response.ok || !response.body || !length) throw new Error('No PDF at ' + this.path);
    const early: Uint8Array[] = [];
    let take = (chunk: Uint8Array): void => {
      early.push(chunk);
    };
    const reading = this.read(response.body, (chunk) => take(chunk));
    reading.catch(() => {});

    const { getDocument, PDFDataRangeTransport, version } = await library;
    if (signal.aborted) throw signal.reason;
    const source = new PDFDataRangeTransport(length, null);
    source.requestDataRange = (begin, end) => {
      fetch(this.path, { signal, headers: { Range: `bytes=${begin}-${end - 1}` } })
        .then(async (part) => {
          if (part.status === 206)
            source.onDataRange(begin, new Uint8Array(await part.arrayBuffer()));
        })
        // It comes with the whole file all the same.
        .catch(() => {});
    };
    for (const chunk of early) source.onDataProgressiveRead(chunk);
    take = (chunk) => source.onDataProgressiveRead(chunk);
    const data = `/assets/pdfjs-${version}/`;
    this.task = getDocument({
      range: source,
      cMapUrl: data + 'cmaps/',
      standardFontDataUrl: data + 'standard_fonts/',
      wasmUrl: data + 'wasm/',
      iccUrl: data + 'iccs/',
      // As while the site was built, so that it asks for the same files.
      useSystemFonts: false,
      CanvasFactory: InkCanvasFactory,
      verbosity: 0,
    });
    const failed = reading.then(
      () => source.onDataProgressiveDone(),
      (error) => {
        void this.task?.destroy();
        throw error;
      },
    );
    return Promise.race([this.task.promise, failed.then(() => this.task!.promise)]);
  }

  private async read(body: ReadableStream<Uint8Array>, take: (chunk: Uint8Array) => void) {
    const reader = body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return;
      this.bytes += value.byteLength;
      take(value);
      this.progress?.();
    }
  }

  close() {
    this.controller.abort();
    void this.task?.destroy();
  }
}

let last: Pdf | undefined;

export function openPdf(path: string) {
  if (last?.path !== path) {
    last?.close();
    last = new Pdf(path);
  }
  return last;
}

export function leavePdf() {
  last?.close();
  last = undefined;
}
