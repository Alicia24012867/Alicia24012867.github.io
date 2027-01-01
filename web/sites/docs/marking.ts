/**
 * Keeps marked words steady. Between the lines of a page there is nothing, and a browser marks all
 * the rest of the page while the pointer is there. So an empty element covers the page under its
 * words as long as some are marked and, for Safari, stands right where they end, as in PDF.js's own
 * viewer.
 */
export function steadyMarking(place: HTMLElement, signal: AbortSignal) {
  // Other browsers find the end by themselves.
  const moves = CSS.supports('font: -apple-system-body');
  let pressed = false;
  let former: Range | undefined;
  const rest = (words: Element) => {
    words.classList.remove('is-marked');
    const end = words.querySelector<HTMLElement>('.pdf-end')!;
    end.style.userSelect = end.style.webkitUserSelect = '';
    words.append(end);
  };
  const release = () => {
    pressed = false;
    place.querySelectorAll('.pdf-words.is-marked').forEach(rest);
  };
  const follow = () => {
    const selection = getSelection();
    const range = selection?.rangeCount ? selection.getRangeAt(0) : undefined;
    for (const words of place.querySelectorAll('.pdf-words')) {
      if (range && (pressed || !range.collapsed) && range.intersectsNode(words))
        words.classList.add('is-marked');
      else if (words.classList.contains('is-marked')) rest(words);
    }
    if (!range || !moves) return;
    const same = (how: number) => former && range.compareBoundaryPoints(how, former) === 0;
    const backwards = same(Range.END_TO_END) || same(Range.START_TO_END);
    former = range.cloneRange();
    const edge = backwards ? range.startContainer : range.endContainer;
    let word: Node | null = edge instanceof Text ? edge.parentNode : edge;
    if (!backwards && range.endOffset === 0) word = word?.previousSibling ?? word;
    const words = word?.parentElement?.closest('.pdf-words.is-marked');
    const end = words?.querySelector<HTMLElement>('.pdf-end');
    if (!end || word === end) return;
    end.style.userSelect = end.style.webkitUserSelect = 'text';
    word!.parentNode!.insertBefore(end, backwards ? word : word!.nextSibling);
  };
  document.addEventListener('pointerdown', () => void (pressed = true), { signal });
  document.addEventListener('pointerup', release, { signal });
  window.addEventListener('blur', release, { signal });
  document.addEventListener('keyup', () => pressed || release(), { signal });
  document.addEventListener('selectionchange', follow, { signal });
}
