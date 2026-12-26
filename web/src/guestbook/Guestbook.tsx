import Conversation from '../comments/Conversation';
import { absoluteUrl } from '../content/urls';

const back = '/guestbook/';

/** Notes from visitors, all in one conversation. */
export default function Guestbook() {
  return (
    <section className="guestbook has-name page-width" aria-labelledby="notes-title">
      <h2 id="notes-title" className="part-name">
        Notes
      </h2>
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
      />
    </section>
  );
}
