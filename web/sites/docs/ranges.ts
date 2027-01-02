import type { PDFDataRangeTransport } from 'pdfjs-dist';

/** PDF.js asks for a PDF in pieces of this size, here and while the site is built. */
export const piece = 32768;

/** Where a piece of a file begins and ends, in bytes. */
export type Part = [begin: number, end: number];

/** As they stand in an attribute of the page: `655360-688128 1015808-1037111`. */
export const readParts = (text = '') =>
  text.split(' ').flatMap((part) => (part ? [part.split('-').map(Number) as Part] : []));

/**
 * All of a PDF comes as one stream, which the browser keeps. PDF.js also wants pieces from far behind
 * it: for the first page those of `early`, which the build has found, and others after a jump. They
 * are asked for beside the stream, so that no page waits until that gets there.
 */
export function ranges(
  path: string,
  length: number,
  early: Part[],
  headers: Headers,
  signal: AbortSignal,
  read: () => number,
) {
  const tag = headers.get('etag');

  async function fetched(begin: number, end: number) {
    if (signal.aborted || begin < read() + 2 * piece || headers.get('accept-ranges') !== 'bytes')
      return;
    try {
      // Chrome lets a range that may be kept wait until the whole file has been written down.
      const response = await fetch(path, {
        signal,
        cache: 'no-store',
        headers: { Range: `bytes=${begin}-${end - 1}` },
      });
      if (
        response.status !== 206 ||
        response.headers.get('content-range') !== `bytes ${begin}-${end - 1}/${length}` ||
        (tag && response.headers.get('etag') !== tag)
      ) {
        await response.body?.cancel();
        return;
      }
      const data = new Uint8Array(await response.arrayBuffer());
      if (data.length === end - begin) return data;
    } catch {
      // The same bytes are on their way in the stream.
    }
  }

  // A file that the browser has kept is here sooner than any piece of it could be.
  const slow = new Promise<boolean>((resolve) => setTimeout(() => resolve(read() < 2 * piece), 50));
  const parts = early.map(([begin, end]) => ({
    begin,
    end,
    data: slow.then((needed) => (needed ? fetched(begin, end) : undefined)),
  }));
  return (source: PDFDataRangeTransport) => {
    source.requestDataRange = async (begin, end) => {
      const part = parts.find((one) => one.begin <= begin && end <= one.end);
      // What is near the stream, or long, comes as soon with that.
      const near = () => begin - read() < Math.max(8 * piece, 2 * (end - begin));
      if (!part && (!(await slow) || near())) return;
      const data = await (part ? part.data : fetched(begin, end));
      if (data && !signal.aborted && read() < end)
        source.onDataRange(
          begin,
          part ? data.subarray(begin - part.begin, end - part.begin) : data,
        );
    };
  };
}
