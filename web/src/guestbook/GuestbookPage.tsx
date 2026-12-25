import PageHead from '../components/layout/PageHead';
import SiteLayout from '../components/layout/SiteLayout';
import PostcardSheet from '../postcard/PostcardSheet';
import Friends from './Friends';
import Guestbook from './Guestbook';
import './guestbook.css';

export default function GuestbookPage() {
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
      <PostcardSheet />
    </SiteLayout>
  );
}
