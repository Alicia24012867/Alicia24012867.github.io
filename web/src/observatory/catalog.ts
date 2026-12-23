import { articlePath, type Collection } from '../content/urls.ts';
import type { ArticleSummary } from '../content/types';

export const topics = {
  journal: 'Life & learning',
  science: 'Scientific computing',
  ml: 'Machine learning',
  hpc: 'Parallel computing',
};
export type Topic = keyof typeof topics;
export type Star = {
  article: ArticleSummary;
  collection: Collection;
  topic: Topic;
  path: string;
};

// Use only public listing fields. Specific research tags win over words in a title.
const subjects: [Topic, RegExp][] = [
  [
    'science',
    /\b(ngspice|spice|numerics|numerical|simulation|scientific computing|timestep)\b|数值|仿真|科学计算/i,
  ],
  [
    'ml',
    /\b(ai|ml|machine learning|deep learning|neural networks?|artificial intelligence|pytorch)\b|机器学习|人工智能|神经网络/i,
  ],
  ['hpc', /\b(hpc|cuda|gpu|openmp|parallel|high[ -]performance computing)\b|高性能计算|并行/i],
];

export function topicFor(article: ArticleSummary): Topic {
  for (const text of [article.tags.join(' '), article.title, article.section]) {
    const match = subjects.find(([, pattern]) => pattern.test(text));
    if (match) return match[0];
  }
  return 'journal';
}

export function makeStars(blog: ArticleSummary[], notes: ArticleSummary[]): Star[] {
  const stars: Star[] = [];
  for (const collection of ['blog', 'notes'] as const) {
    // The listing already omits unlisted documents and drafts.
    for (const article of collection === 'blog' ? blog : notes) {
      if (article.locked) continue;
      stars.push({
        article,
        collection,
        topic: topicFor(article),
        path: articlePath(collection, article.slug),
      });
    }
  }
  return stars.sort(
    (a, b) =>
      Date.parse(b.article.date) - Date.parse(a.article.date) || a.path.localeCompare(b.path),
  );
}

export function randomStar(stars: Star[], last?: Star): Star | undefined {
  if (!stars.length) return undefined;
  const choices = stars.length > 1 ? stars.filter((star) => star !== last) : stars;
  return choices[Math.floor(Math.random() * choices.length)];
}
