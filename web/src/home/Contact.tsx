import { lazy, useEffect, useRef, useState } from 'react';
import Icon from '../components/Icon';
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
    <section
      className="contact-section section-space journal-width"
      id="contact"
      aria-labelledby="contact-title"
    >
      <div className="contact-card" data-arrive="">
        <div className="contact-copy">
          <h2 className="part-title" id="contact-title">
            Let our worlds meet
          </h2>
          <p>Have a question about code, learning, or an interesting idea? Say hello.</p>
          <div className="contact-ways">
            <a className="button button-primary" href={`mailto:${profile.email}`}>
              <Icon name="mail" />
              Send an email
            </a>
            <a
              className="button button-ghost"
              href="#postcard"
              id="postcard"
              aria-haspopup="dialog"
            >
              <Icon name="pen" />
              Write a postcard
            </a>
          </div>
          <a className="more-link" href="/guestbook/">
            Or leave a note in the guestbook <Icon name="arrow" />
          </a>
        </div>
        <div className="contact-address">
          <Postage />
          <p>
            <small>To</small> {profile.fullName}
          </p>
          <button className="email-copy" onClick={copyEmail} aria-label="Copy email address">
            <span>{profile.email}</span>
            <Icon name={copied ? 'check' : 'copy'} />
          </button>
          <p className="copy-status" role="status">
            {copyStatus}
          </p>
        </div>
      </div>
      {room && (
        <Room id={room.id} title="A Postcard to Alicia" close={() => leave('#contact')}>
          <room.Content />
        </Room>
      )}
    </section>
  );
}
