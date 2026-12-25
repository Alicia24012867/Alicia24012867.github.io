import blogTitles from 'virtual:articles/titles';
import noteTitles from 'virtual:notes/titles';
import SiteLayout from './components/layout/SiteLayout';
import PetalSky from './components/petals/PetalSky';
import Icon from './components/Icon';
import { blogUrl, wikiUrl } from './config/sites.mjs';
import { textLanguage } from './content/language.mjs';
import { suggestionsFor } from './content/suggest';
import { keepForOffline } from './offline';
import { showPage } from './pages';
import Painting from './sky/Painting';
import Sky from './sky/Sky';
import SunAndMoon from './sky/SunAndMoon';
import './styles/global.css';
import './styles/not-found.css';

keepForOffline();

showPage(import.meta.url, () => {
  // Only titles and slugs come along, so a wrong address can still point the way.
  const suggestions = suggestionsFor(window.location.pathname, {
    blog: blogTitles,
    notes: noteTitles,
  });
  return (
    <SiteLayout section="not-found">
      <Sky className="not-found painted-sky over-clouds" aria-labelledby="not-found-title">
        <Painting alt="" />
        <div className="not-found-wash" />
        <SunAndMoon />
        {/* No petals here, only what falls when the weather brings it. */}
        <PetalSky count={0} />
        <div className="not-found-inner page-width">
          <div className="not-found-copy">
            <h1 id="not-found-title">
              <span className="not-found-code">404</span>
              Page not found.
            </h1>
            <p>This page may have moved, or the address may be misspelled.</p>
            {suggestions.length > 0 && (
              <nav className="not-found-suggestions" aria-labelledby="not-found-suggestions">
                <p id="not-found-suggestions">Perhaps you meant</p>
                <ul>
                  {suggestions.map(({ collection, title, path }) => (
                    <li key={path}>
                      <a href={path}>
                        <span lang={textLanguage(title)}>{title}</span>
                        <small>{collection === 'blog' ? 'Blog' : 'Wiki'}</small>
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
            <nav className="not-found-links" aria-label="Find your way back">
              <a className="more-link" href="/">
                Home <Icon name="arrow" />
              </a>
              <a className="more-link" href={blogUrl}>
                Blog
              </a>
              <a className="more-link" href={wikiUrl}>
                Wiki
              </a>
            </nav>
          </div>
        </div>
      </Sky>
    </SiteLayout>
  );
});
