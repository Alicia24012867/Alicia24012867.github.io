import {
  Component,
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import Icon from '../components/Icon';
import './study.css';

/**
 * Which of these rooms the address asks for, by its hash, and how to leave it for another place on
 * the page.
 */
export function useRoom<Known extends { id: string }>(rooms: readonly Known[]) {
  const current = () => rooms.find((room) => '#' + room.id === location.hash);
  const [room, setRoom] = useState(current);
  useEffect(() => {
    const change = () => setRoom(current());
    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change);
  }, []);
  const leave = (place: string) => {
    history.replaceState(history.state, '', place);
    setRoom(undefined);
  };
  return [room, leave] as const;
}

/** What a room holds is fetched as it opens. Without a connection it says so, and the page stays. */
class Contents extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed)
      return <p role="alert">This couldn’t be opened. Reload the page once you’re online.</p>;
    return <Suspense fallback={<p role="status">Opening…</p>}>{this.props.children}</Suspense>;
  }
}

/** A sheet over the page, opened from the link with the same id. */
export default function Room({
  id,
  title,
  close,
  children,
}: {
  id: string;
  title: string;
  close: () => void;
  children: ReactNode;
}) {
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
      className={'study-panel room-' + id}
      aria-labelledby="room-title"
      ref={ref}
      onCancel={close}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className="room-sheet">
        <header>
          <i className={'shelf-paint shelf-' + id} aria-hidden="true" />
          <h2 id="room-title">{title}</h2>
          <button className="icon-button" aria-label="Close" onClick={close}>
            <Icon name="close" />
          </button>
        </header>
        <Contents>{children}</Contents>
      </div>
    </dialog>
  );
}
