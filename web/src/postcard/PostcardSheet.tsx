import { Component, lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Icon from '../components/Icon';
import './sheet.css';

const id = 'postcard';
const Postcard = lazy(() => import('./Postcard'));
const asked = () => location.hash === '#' + id;

/** The card is fetched as the sheet opens. Without a connection it says so, and the page stays. */
class Contents extends Component<object, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed)
      return <p role="alert">This couldn’t be opened. Reload the page once you’re online.</p>;
    return (
      <Suspense fallback={<p role="status">Opening…</p>}>
        <Postcard />
      </Suspense>
    );
  }
}

function Sheet({ close }: { close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const node = ref.current!;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (document.activeElement === document.body)
      document.getElementById(id)?.scrollIntoView({ block: 'center', behavior: 'instant' });
    node.showModal();
    return () => {
      node.close();
      document.body.style.overflow = previous;
    };
  }, []);
  return (
    <dialog
      data-no-blossoms=""
      className="postcard-sheet"
      aria-labelledby="postcard-title"
      ref={ref}
      onCancel={close}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div>
        <header>
          <i aria-hidden="true" />
          <h2 id="postcard-title">A Postcard to Alicia</h2>
          <button className="icon-button" aria-label="Close" onClick={close}>
            <Icon name="close" />
          </button>
        </header>
        <Contents />
      </div>
    </dialog>
  );
}

/** The postcard to write, on a sheet over the page: the link with the same id opens it. */
export default function PostcardSheet() {
  const [open, setOpen] = useState(asked);
  useEffect(() => {
    const change = () => setOpen(asked());
    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change);
  }, []);
  const close = () => {
    history.replaceState(history.state, '', location.pathname);
    setOpen(false);
  };
  return open ? <Sheet close={close} /> : null;
}
