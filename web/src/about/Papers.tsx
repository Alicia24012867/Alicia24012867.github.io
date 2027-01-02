import Part from '../components/layout/Part';
import { profile } from '../config/profile';
import { docSections } from '../config/sections.mjs';
import { docsUrl } from '../config/sites.mjs';
import Entry from '../content/Entry';
import type { DocumentLink } from '../documents/types';
import { appearance, authorship } from './authorship';

/** Each paper with its year and its LaTeX, where it appeared and Alicia's place among the authors. */
export default function Papers({ papers }: { papers: DocumentLink[] }) {
  return (
    <Part
      id="papers"
      title="Papers"
      aside={<a href={new URL(docSections.byId('papers').href, docsUrl).href}>All papers</a>}
    >
      <ol className="entries">
        {papers.map((paper) => {
          const { place, year } = appearance(paper);
          return (
            <Entry
              key={paper.path}
              href={new URL(paper.path, docsUrl).href}
              title={paper.title}
              about={[place, authorship(paper, profile.name)].filter(Boolean).join('\u00a0· ')}
            >
              <span>{year}</span>
              {paper.latex && (
                <span>
                  <a
                    href={new URL(paper.latex, docsUrl).href}
                    download
                    aria-label={`LaTeX source of ${paper.title}`}
                  >
                    LaTeX
                  </a>
                </span>
              )}
            </Entry>
          );
        })}
      </ol>
    </Part>
  );
}
