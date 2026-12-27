import { createRoot } from 'react-dom/client';
import PostcardSheet from '../../src/postcard/PostcardSheet';

/** Puts the postcard and its sheet into the page. Returns what takes them away. */
export function mountPostcardSheet() {
  const host = document.createElement('div');
  document.getElementById('main')!.append(host);
  const root = createRoot(host);
  root.render(<PostcardSheet />);
  return () => {
    root.unmount();
    host.remove();
  };
}
