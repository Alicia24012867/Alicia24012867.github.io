import { createPortal } from 'react-dom';
import { createRoot } from 'react-dom/client';
import Conversation from '../../src/comments/Conversation';
import { absoluteUrl } from '../../src/content/urls';

const back = '/guestbook/';

/** Mounts the guestbook conversation directly inside `.guestbook` once near the viewport. */
export function mountGuestbookNotes(section: HTMLElement) {
  const placeholder = section.querySelector('[data-static]');
  placeholder?.remove();
  const host = document.createElement('div');
  const root = createRoot(host);
  root.render(
    createPortal(
      <Conversation
        what="The guestbook"
        opening="Opening the guestbook…"
        term="Guestbook"
        backlink={absoluteUrl(back)}
        thread="guestbook"
        back={back}
        words={{
          noun: 'note',
          send: 'Sign the guestbook',
          placeholder: 'Leave a note…',
          empty: 'No notes yet — yours can be the first.',
        }}
      />,
      section,
    ),
  );
  return () => root.unmount();
}
