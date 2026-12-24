import { loadArticle } from 'virtual:notes';
import { wikiUrl } from '../src/config/sites.mjs';
import ContentPage from '../src/content/ContentPage';
import { noteIndex } from '../src/notes/catalog';
import { keepForOffline } from '../src/offline';
import { showPage } from '../src/pages';
import WikiHome from './WikiHome';
import WikiLayout from './WikiLayout';
import { NoteAlone, NoteLoading, NoteMissing } from './WikiPage';
import '../src/styles/global.css';
import '../src/styles/content.css';
import './wiki.css';

const loadReader = () => import('./WikiNote');

keepForOffline();

showPage(import.meta.url, () => (
  <ContentPage
    section="notes"
    origin={wikiUrl}
    bySlug={noteIndex.bySlug}
    titles={{
      listing: 'Alicia’s Wiki',
      missing: 'Not here yet · Alicia’s Wiki',
      suffix: ' · Alicia’s Wiki',
    }}
    description="Alicia’s wiki: formulas, source code, CUDA APIs, and SPICE algorithms."
    Layout={WikiLayout}
    Listing={WikiHome}
    Loading={NoteLoading}
    Alone={NoteAlone}
    Missing={NoteMissing}
    loadBody={loadArticle}
    loadReader={loadReader}
  />
));
