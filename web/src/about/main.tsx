import { keepForOffline } from '../offline';
import { showPage } from '../pages';
import '../styles/global.css';
import AboutPage from './AboutPage';

keepForOffline();

showPage(import.meta.url, () => <AboutPage />);
