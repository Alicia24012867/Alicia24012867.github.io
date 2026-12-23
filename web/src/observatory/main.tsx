import { showPage } from '../pages';
import { keepForOffline } from '../offline';
import Observatory from './Observatory';
import '../styles/global.css';
import '../sky/sky.css';
import './observatory.css';

keepForOffline();
showPage(import.meta.url, () => <Observatory />);
