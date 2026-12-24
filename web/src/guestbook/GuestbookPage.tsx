import { lazy } from 'react';
import PageHead from '../components/layout/PageHead';
import SiteLayout from '../components/layout/SiteLayout';
import Room, { useRoom } from '../study/Room';
import Friends from './Friends';
import Guestbook from './Guestbook';
import './guestbook.css';

const rooms = [{ id: 'postcard', Content: lazy(() => import('../postcard/Postcard')) }];

export default function GuestbookPage() {
  const [room, leave] = useRoom(rooms);
  return (
    <SiteLayout section="guestbook">
      <PageHead title="Leave a note">
        Passing through? Say hi, share a thought, or leave a few kind words for whoever visits next.
        You can also{' '}
        <a href="#postcard" id="postcard" aria-haspopup="dialog">
          write a postcard
        </a>
        .
      </PageHead>
      <Guestbook />
      <Friends />
      {room && (
        <Room id={room.id} title="A Postcard to Alicia" close={() => leave(location.pathname)}>
          <room.Content />
        </Room>
      )}
    </SiteLayout>
  );
}
