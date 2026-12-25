import { loadArticle } from 'virtual:articles';
import ContentPage from '../src/content/ContentPage';
import { keepForOffline } from '../src/offline';
import { showPage } from '../src/pages';
import ArticleIndex from './ArticleIndex';
import { BlogLayout, PostAlone, PostLoading, PostMissing } from './BlogPage';
import { blogIndex } from './catalog';
import '../src/styles/global.css';
import '../src/styles/content.css';

const loadReader = () => import('./ArticleReader');

keepForOffline();

showPage(import.meta.url, () => (
  <ContentPage
    section="blog"
    bySlug={blogIndex.bySlug}
    titles={{
      listing: 'Alicia’s Blog',
      missing: 'Not here yet · Alicia’s Blog',
      suffix: ' · Alicia’s Blog',
    }}
    description="Alicia’s blog — essays on learning, code, and moments worth remembering."
    Layout={BlogLayout}
    Listing={ArticleIndex}
    Loading={PostLoading}
    Alone={PostAlone}
    Missing={PostMissing}
    loadBody={loadArticle}
    loadReader={loadReader}
  />
));
