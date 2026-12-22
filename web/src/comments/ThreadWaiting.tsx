import type { ReactNode } from 'react';
import Icon from '../components/Icon';

/** What stands where a conversation will be, until it is there. */
export default function ThreadWaiting({ children }: { children: ReactNode }) {
  return (
    <div className="thread-waiting" role="status">
      <Icon name="cloud" />
      <p>{children}</p>
    </div>
  );
}
