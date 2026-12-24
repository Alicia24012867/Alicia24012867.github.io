import { keepForOffline } from '../offline';
import { showPage } from '../pages';
import '../styles/global.css';
import DeskPage from './DeskPage';

keepForOffline();

showPage(import.meta.url, () => <DeskPage />);
