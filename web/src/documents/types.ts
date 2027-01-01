/** An entry of a PDF's own contents: what it is called, and the page it is on. */
export interface OutlineItem {
  title: string;
  /** Counted from 1, as `#page=` in an address counts. */
  page: number;
  /** How far down that page it is, in points, unless it is at the top. */
  y?: number;
}

/** The part of a page that is shown, in points from the page's upper left corner. */
export interface PageBox {
  left: number;
  top: number;
  width: number;
  height: number;
  /** All of the page, as its colour goes up to the edge. Any other is ink on white paper. */
  whole?: boolean;
}

/** One of the PDFs under content/docs, with all that the site says of it. */
export interface DocumentSummary {
  /** Its folder and its file's name, each space a hyphen: `summaries/linear-algebra`. */
  slug: string;
  title: string;
  /** One sentence, or empty. */
  description: string;
  date: string;
  /** Empty where it has not changed since. */
  updated: string;
  /** One of `docSections`, by the folder that it is in. */
  section: string;
  tags: string[];
  /** Language from the front matter, introduction or title (`zh-CN` or `en`). */
  lang: string;
  /** As on the document itself. Empty where its front matter names none. */
  authors: string[];
  /** Where it appeared, such as `Preprint` or a journal and its year, or empty. */
  venue: string;
  /** The DOI, arXiv and the code, where there are any, in this order. */
  links: { label: string; href: string }[];
  /** The entry for a bibliography, or empty. */
  bibtex: string;
  pdf: {
    /** In the folder of the document's page: `/summaries/linear-algebra/linear-algebra.pdf`. */
    url: string;
    name: string;
    bytes: number;
    pages: number;
  };
  /** The first page as a picture: its upper part, or all of it where it is wider than high. */
  preview: {
    width: number;
    height: number;
    /** Whether the whole page is on it. */
    whole: boolean;
    /** Dark ink on white paper, which can turn into light ink at night. */
    ink: boolean;
    /** Addresses and widths, as in `srcset`. */
    avif: string;
    webp: string;
    /** For an `img` without `srcset`. */
    src: string;
    /** Where on the page the picture begins, and how wide the page is, in points. */
    top: number;
    page: number;
  };
  pages: PageBox[];
  /** What PDF.js asks for beside the PDF, such as tables of Chinese characters. */
  needs: string[];
  /** Its contents, with what is under each where the list stays short. */
  outline: (OutlineItem & { items: OutlineItem[] })[];
  /** The abstract, or a few words on it, as HTML. Empty where there are none. */
  html: string;
  hasMath: boolean;
  share: { path: string; image: string };
}
