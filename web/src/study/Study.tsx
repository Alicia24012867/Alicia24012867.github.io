import { lazy } from 'react';
import Room, { useRoom } from './Room';

const rooms = [
  {
    id: 'laboratory',
    title: 'The Little Laboratory',
    label: 'Experiment',
    Content: lazy(() => import('./Laboratory')),
  },
  {
    id: 'journal',
    title: 'Pressed Flower Journal',
    label: 'Collect',
    Content: lazy(() => import('./Journal')),
  },
  {
    id: 'letters',
    title: 'Letters Through Time',
    label: 'Read',
    Content: lazy(() => import('./Letters')),
  },
];

export default function Study() {
  const [room, leave] = useRoom(rooms);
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
      {room && (
        <Room key={room.id} id={room.id} title={room.title} close={() => leave('#desk')}>
          <room.Content />
        </Room>
      )}
    </>
  );
}
