import { lazy, useEffect, useRef, useState } from 'react';
import Icon from '../components/Icon';
import Part from '../components/layout/Part';
import { profile } from '../config/profile';
import Room, { useRoom } from '../study/Room';
import Postage from './Postage';

const rooms = [{ id: 'postcard', Content: lazy(() => import('../postcard/Postcard')) }];

export default function Contact() {
  const [room, leave] = useRoom(rooms);
  const [copyStatus, setCopyStatus] = useState('');
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(copyTimer.current), []);

  async function copyEmail() {
    clearTimeout(copyTimer.current);
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopyStatus('Email copied. Looking forward to hearing from you!');
    } catch {
      setCopyStatus(`Please copy this email address: ${profile.email}`);
    }
    copyTimer.current = setTimeout(() => setCopyStatus(''), 6000);
  }

  const copied = copyStatus.startsWith('Email copied');
  return (
    <>
      <Part id="contact" title="Let our worlds meet" className="contact">
        <div className="mail" data-arrive="">
          <div>
            <p>Have a question about code, learning, or an interesting idea? Say hello.</p>
            <p className="mail-address">
              <a href={`mailto:${profile.email}`}>{profile.email}</a>
              <button className="icon-button" onClick={copyEmail} aria-label="Copy email address">
                <Icon name={copied ? 'check' : 'copy'} />
              </button>
            </p>
            <p className="mail-ways">
              <a className="more-link" href="#postcard" id="postcard" aria-haspopup="dialog">
                Write a postcard <Icon name="arrow" />
              </a>
              <a className="more-link" href="/guestbook/">
                Leave a note in the guestbook <Icon name="arrow" />
              </a>
            </p>
            <p className="copy-status" role="status">
              {copyStatus}
            </p>
          </div>
          <Postage />
        </div>
      </Part>
      {room && (
        <Room id={room.id} title="A Postcard to Alicia" close={() => leave('#contact')}>
          <room.Content />
        </Room>
      )}
    </>
  );
}
