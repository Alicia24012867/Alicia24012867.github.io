import PageHead from '../components/layout/PageHead';
import SiteLayout from '../components/layout/SiteLayout';
import Bottle from './Bottle';
import Friends from './Friends';
import Guestbook from './Guestbook';
import './guestbook.css';

export default function GuestbookPage() {
  return (
    <SiteLayout section="guestbook">
      <PageHead kind="Guestbook" title="Leave a note" drawing={<Bottle />}>
        Passing through? Say hi, share a thought, or leave a few kind words for whoever visits next.
      </PageHead>
      <Guestbook />
      <Friends />
    </SiteLayout>
  );
}
