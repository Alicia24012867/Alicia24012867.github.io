import SiteLayout from '../components/layout/SiteLayout';
import { keepForOffline } from '../offline';
import { showPage } from '../pages';
import Shore from '../sky/Shore';
import StarPage from './StarPage';
import '../styles/global.css';

keepForOffline();

showPage(import.meta.url, () => (
  <SiteLayout section="sky">
    <StarPage />
    <Shore />
  </SiteLayout>
));
