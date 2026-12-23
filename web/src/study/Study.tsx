import { lazy, Suspense, useLayoutEffect, useRef, useState, useEffect } from 'react';
import Icon from '../components/Icon';
import './study.css';

const rooms = [
  {
    id: 'laboratory',
    title: 'The Little Laboratory',
    label: 'Experiment',
    content: lazy(() => import('./Laboratory')),
  },
  {
    id: 'journal',
    title: 'Pressed Flower Journal',
    label: 'Collect',
    content: lazy(() => import('./Journal')),
  },
  {
    id: 'letters',
    title: 'Letters Through Time',
    label: 'Read',
    content: lazy(() => import('./Letters')),
  },
];
const current = () => rooms.find((room) => '#' + room.id === location.hash);
function Panel({ room, close }: { room: (typeof rooms)[number]; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const node = ref.current!;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (document.activeElement === document.body)
      document.getElementById(room.id)?.scrollIntoView({ block: 'center', behavior: 'instant' });
    node.showModal();
    return () => {
      node.close();
      document.body.style.overflow = previous;
    };
  }, []);
  const Content = room.content;
  return (
    <dialog
      data-no-blossoms=""
      className={'study-panel room-' + room.id}
      aria-labelledby="room-title"
      ref={ref}
      onCancel={close}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className="room-sheet">
        <header>
          <i className={'shelf-paint shelf-' + room.id} aria-hidden="true" />
          <h2 id="room-title">{room.title}</h2>
          <button className="icon-button" aria-label="Close" onClick={close}>
            <Icon name="close" />
          </button>
        </header>
        <Suspense fallback={<p role="status">Opening…</p>}>
          <Content />
        </Suspense>
      </div>
    </dialog>
  );
}

export default function Study() {
  const [room, setRoom] = useState(current);
  useEffect(() => {
    const change = () => setRoom(current());
    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change);
  }, []);
  function close() {
    history.replaceState(history.state, '', '#desk');
    setRoom(undefined);
  }
  return (
    <>
      <nav data-no-blossoms="" className="desk-shelf" aria-label="More from the desk">
        {rooms.map((item) => (
          <a href={'#' + item.id} id={item.id} key={item.id} aria-haspopup="dialog">
            <i className={'shelf-paint shelf-' + item.id} aria-hidden="true" />
            <span>
              <small>{item.label}</small>
              {item.title}
            </span>
          </a>
        ))}
      </nav>
      {room && <Panel key={room.id} room={room} close={close} />}
    </>
  );
}
