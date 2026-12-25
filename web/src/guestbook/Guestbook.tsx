import Conversation from '../comments/Conversation';
import { absoluteUrl } from '../content/urls';

const back = '/guestbook/';

/** Notes from visitors, all in one conversation. */
export default function Guestbook() {
  return (
    <section className="guestbook page-width" aria-label="Notes from visitors">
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
          empty: 'No notes yet. Yours could be the first.',
        }}
      />
    </section>
  );
}
