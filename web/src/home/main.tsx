import Home from './Home';
import { keepForOffline } from '../offline';
import { showPage } from '../pages';
import '../styles/global.css';
import './home.css';

/** What used to be a part of the homepage and has a page of its own now. Old links still find it. */
const moved: Record<string, string> = {
  '#about': '/about/',
  '#explore': '/about/#explore',
  '#contact': '/about/#contact',
  '#desk': '/desk/',
  '#laboratory': '/desk/#laboratory',
  '#journal': '/desk/#journal',
  '#letters': '/desk/#letters',
  '#guestbook': '/guestbook/',
  '#postcard': '/guestbook/#postcard',
  '#links': '/guestbook/#friends',
};

const place = location.pathname === '/' ? moved[location.hash] : undefined;
if (place) location.replace(place);
else {
  keepForOffline();
  showPage(import.meta.url, () => <Home />);
}
