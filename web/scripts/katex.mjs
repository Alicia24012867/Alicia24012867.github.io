// Drop the other sources before Vite follows their URLs and publishes the files.
export const katexFonts = () => ({
  postcssPlugin: 'katex-fonts',
  Declaration: {
    src(declaration) {
      if (
        declaration.parent.name !== 'font-face' ||
        !/(?:^|[/\\])katex\.min\.css(?:\?|$)/.test(declaration.source.input.file)
      )
        return;
      const source = declaration.value.split(',').find((part) => part.includes('.woff2'));
      if (!source) throw new Error('KaTeX 的字体缺少 WOFF2 文件');
      declaration.value = source.trim();
    },
  },
});

// KaTeX's sheet is flat. Only discard a selector if a class it requires is missing.
// A class in :not() need never appear, and counters can start outside the formula.
export function formulaStyles(css, html) {
  const classes = new Set();
  for (const [, , names] of html.matchAll(/\sclass\s*=\s*(["'])(.*?)\1/gs))
    for (const name of names.split(/\s+/)) classes.add(name);
  const possible = (selector) => {
    const required = selector.replace(/:not\(\.[\w-]+\)|::?(?:before|after)\b/g, '');
    if (/[^\w.\s*>+~-]|\.katex-error/.test(required)) return true;
    return [...required.matchAll(/\.([\w-]+)/g)].every(([, name]) => classes.has(name));
  };

  const families = new Set();
  const rules = css.replace(/([^{}]+)\{([^{}]*)\}/g, (rule, selectors, body) => {
    if (selectors.trim() === '@font-face') return rule;
    if (!body.includes('counter-') && !selectors.split(',').some(possible)) return '';
    for (const family of body.match(/KaTeX_\w+/g) ?? []) families.add(family);
    return rule;
  });
  return rules.replace(/@font-face\{[^}]*\}/g, (face) => {
    const family = face.match(/font-family:\s*['"]?(KaTeX_\w+)/)?.[1];
    return !family || families.has(family) ? face : '';
  });
}
