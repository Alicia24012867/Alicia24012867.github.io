import { textLanguage } from './language.mjs';
import { suggestionsFor } from './suggest';

/** On a page for a document that is not there, says in `line` which one may have been meant. */
export function sayWhatWasMeant(line: Element, titles: Parameters<typeof suggestionsFor>[1]) {
  const meant = suggestionsFor(location.pathname, titles);
  if (!meant.length) return;
  line.textContent = 'Perhaps you meant ';
  meant.forEach(({ path, title }, index) => {
    const link = document.createElement('a');
    link.href = path;
    link.lang = textLanguage(title);
    link.textContent = title;
    if (index) line.append(' or ');
    line.append(link);
  });
  line.append('?');
}
