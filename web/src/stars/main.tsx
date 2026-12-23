import SiteLayout from '../components/layout/SiteLayout';
import { keepForOffline } from '../offline';
import { showPage } from '../pages';
import StarPage from './StarPage';
import '../styles/global.css';
import '../styles/content.css';

keepForOffline();

showPage(import.meta.url, () => (
  <SiteLayout section="sky">
    <StarPage />
  </SiteLayout>
));
