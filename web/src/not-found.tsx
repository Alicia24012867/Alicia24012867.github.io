import blogTitles from 'virtual:articles/titles';
import noteTitles from 'virtual:notes/titles';
import SiteLayout from './components/layout/SiteLayout';
import PetalSky from './components/petals/PetalSky';
import Icon from './components/Icon';
import { wikiUrl } from './config/sites.mjs';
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
            <p className="not-found-description">
              This page may have moved, or the address may be misspelled.
            </p>
            {suggestions.length > 0 && (
              <nav className="not-found-suggestions" aria-labelledby="not-found-suggestions">
                <p className="eyebrow" id="not-found-suggestions">
                  Perhaps you meant
                </p>
                <ul>
                  {suggestions.map(({ collection, title, path }) => (
                    <li key={path}>
                      <a href={path}>
                        <span className="not-found-suggestion-title" lang={textLanguage(title)}>
                          {title}
                        </span>
                        <small>{collection === 'blog' ? 'Blog' : 'Wiki'}</small>
                        <Icon name="arrow" />
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
            <nav className="not-found-links" aria-label="Find your way back">
              <a className="button button-primary" href="/">
                Back to Home <Icon name="arrow" />
              </a>
              <a className="more-link" href="/blog/">
                Blog <Icon name="arrow" />
              </a>
              <a className="more-link" href={wikiUrl}>
                Wiki <Icon name="arrow" />
              </a>
            </nav>
            <p className="not-found-stars">
              Lost? Travellers have always gone <a href="/sky/">by the stars</a>.
            </p>
          </div>
        </div>
      </Sky>
    </SiteLayout>
  );
});
