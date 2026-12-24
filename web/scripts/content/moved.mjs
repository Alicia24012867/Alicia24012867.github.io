import { sharePath } from '../../src/config/sharing.mjs';
import { escapeHtml } from './text.mjs';

/** A page that only sends its readers on to `target`, with the search and the place they name. */
export const movedPage = (target) => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Moved · Alicia</title>
    <link rel="canonical" href="${escapeHtml(target)}" />
    <script>
      location.replace(${JSON.stringify(target).replaceAll('<', '\\u003c')} + location.search + location.hash);
    </script>
    <meta http-equiv="refresh" content="0; url=${escapeHtml(target)}" />
  </head>
  <body>
    <p>This page is now at <a href="${escapeHtml(target)}">${escapeHtml(target)}</a>.</p>
  </body>
</html>
`;

/**
 * Documents that were pages of this site at `from`, and are now on another at `to`: a small page
 * stays at each old address and sends its readers on.
 */
export function movedPlugin({ readCatalog }, { from, to }) {
  return {
    name: 'site-moved',
    generateBundle() {
      const leave = (address, target) =>
        this.emitFile({
          type: 'asset',
          fileName: `${decodeURIComponent(address).slice(1)}index.html`,
          source: movedPage(target),
        });
      leave(from, to);
      for (const { slug, locked } of readCatalog().articles)
        if (!locked) leave(sharePath(from, slug), sharePath(to, slug));
    },
  };
}
