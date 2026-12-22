/**
 * Touch screens keep `:hover` on what was tapped last until the next tap, as if it were still
 * under the finger. This PostCSS plugin leaves the rules with it to pointers that hover: it sets
 * each into `@media (hover: hover)`, apart from the other selectors of its list.
 */
export const hoverForPointers = () => ({
  postcssPlugin: 'hover-for-pointers',
  Rule(rule, { AtRule }) {
    if (!rule.selector.includes(':hover')) return;
    for (let around = rule.parent; around; around = around.parent)
      if (around.name === 'media' && /\bhover\b/.test(around.params)) return;
    const others = rule.selectors.filter((selector) => !selector.includes(':hover'));
    if (others.length) rule.cloneBefore({ selectors: others });
    const media = new AtRule({ name: 'media', params: '(hover: hover)', source: rule.source });
    rule.selectors = rule.selectors.filter((selector) => selector.includes(':hover'));
    rule.replaceWith(media);
    media.append(rule);
  },
});
