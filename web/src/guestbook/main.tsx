import { keepForOffline } from '../offline';
import { showPage } from '../pages';
import '../styles/global.css';
import GuestbookPage from './GuestbookPage';

keepForOffline();

showPage(import.meta.url, () => <GuestbookPage />);
