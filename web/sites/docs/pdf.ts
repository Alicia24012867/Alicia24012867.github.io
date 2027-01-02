import type { PDFDocumentLoadingTask, PDFWorker } from 'pdfjs-dist';
import engineUrl from 'pdfjs-dist/legacy/build/pdf.min.mjs?url';
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import { InkCanvasFactory } from './ink';
import { piece, ranges, readParts, type Part } from './ranges';

export type Engine = typeof import('pdfjs-dist');

let attempts = 0;
let engine: Promise<Engine> | undefined;

/** PDF.js, as a file of its own that only reading needs. */
export function loadEngine() {
  const url = attempts ? engineUrl + '?retry=' + attempts : engineUrl;
  return (engine ??= import(/* @vite-ignore */ url).then(
    (library: Engine) => {
      library.GlobalWorkerOptions.workerSrc = workerUrl;
      return library;
    },
    (error) => {
      attempts++;
      engine = undefined;
      throw error;
    },
  ));
}

/** A PDF that can be read while it still arrives. A press on its link starts it. */
class Pdf {
  path: string;
  bytes = 0;
  private early: Part[];
  progress?: () => void;
  failed?: () => void;
  ready: ReturnType<Pdf['open']>;
  private controller = new AbortController();
  private task?: PDFDocumentLoadingTask;
  private port?: Worker;
  private worker?: PDFWorker;
  private opened = false;

  constructor(path: string, length: number, early: Part[]) {
    this.path = path;
    this.early = early;
    this.ready = this.open(length);
  }

  private fail = () => {
    if (this.controller.signal.aborted) return;
    this.close();
    if (last === this) last = undefined;
    this.failed?.();
  };

  private async open(size: number) {
    const { signal } = this.controller;
    try {
      this.port = new Worker(workerUrl, { type: 'module' });
      this.port.addEventListener('error', this.fail, { signal });
      const [library, stream] = await Promise.all([loadEngine(), this.stream(size)]);
      signal.throwIfAborted();
      const { getDocument, PDFDataRangeTransport, PDFWorker, version } = library;
      this.worker = PDFWorker.create({ port: this.port, verbosity: 0 });
      const source = new PDFDataRangeTransport(stream.length, null);
      stream.start(source);
      const data = `/assets/pdfjs-${version}/`;
      this.task = getDocument({
        worker: this.worker,
        range: source,
        rangeChunkSize: piece,
        cMapUrl: data + 'cmaps/',
        standardFontDataUrl: data + 'standard_fonts/',
        wasmUrl: data + 'wasm/',
        iccUrl: data + 'iccs/',
        // As while the site was built, so that it asks for the same files.
        useSystemFonts: false,
        CanvasFactory: InkCanvasFactory,
        verbosity: 0,
      });
      const pdf = await this.task.promise;
      this.opened = true;
      return { pdf, library };
    } catch {
      this.fail();
    }
  }

  private async stream(size: number) {
    const { signal } = this.controller;
    const response = await fetch(this.path, { signal });
    const length = Number(response.headers.get('content-length')) || size;
    if (response.status !== 200 || !response.body || !length)
      throw new Error('No PDF at ' + this.path);
    const attach = ranges(
      this.path,
      length,
      this.early,
      response.headers,
      signal,
      () => this.bytes,
    );
    const early: Uint8Array[] = [];
    let take = (chunk: Uint8Array): void => {
      early.push(chunk);
    };
    const reading = this.read(response.body, (chunk) => take(chunk), length);
    reading.catch(this.fail);
    return {
      length,
      start(source: InstanceType<Engine['PDFDataRangeTransport']>) {
        attach(source);
        take = (chunk) => source.onDataProgressiveRead(chunk);
        for (const chunk of early) take(chunk);
        early.length = 0;
        void reading.then(
          () => source.onDataProgressiveDone(),
          () => {},
        );
      },
    };
  }

  private async read(
    body: ReadableStream<Uint8Array>,
    take: (chunk: Uint8Array) => void,
    length: number,
  ) {
    const reader = body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      this.bytes += value.byteLength;
      if (this.bytes > length) throw new Error('PDF longer than expected');
      take(value);
      this.progress?.();
    }
    if (this.bytes !== length) throw new Error('Incomplete PDF');
  }

  close() {
    if (this.controller.signal.aborted) return;
    this.controller.abort();
    // PDF.js does not own a port passed to it. Let it finish with the document first.
    const stop = () => {
      this.worker?.destroy();
      this.port?.terminate();
    };
    const done = this.task?.destroy();
    if (this.opened && done) void done.then(stop, stop);
    else {
      void done?.catch(() => {});
      stop();
    }
  }
}

let last: Pdf | undefined;
let expiry = 0;

/** `data` is that of the element that shows the PDF or leads to it. */
export function openPdf({ pdf, bytes, early }: DOMStringMap, pressed = false) {
  clearTimeout(expiry);
  if (!last || last.path !== pdf) {
    last?.close();
    last = new Pdf(pdf!, Number(bytes), readParts(early));
  }
  // A press can turn into a drag, or a navigation can be cancelled.
  if (pressed) expiry = window.setTimeout(leavePdf, 15000);
  return last;
}

export function leavePdf(file = last) {
  file?.close();
  if (last === file) last = undefined;
}
