import { useState } from 'react';
import Icon from '../components/Icon';
import { friendLinks, visibleLinks } from '../config/links';
import { linkAddress, linkIcon, type LinkIcon } from './linkIcon';

// The configuration is static, so empty entries are dropped once.
const friends = visibleLinks(friendLinks).map((link) => ({
  ...link,
  icon: linkIcon(link),
  address: linkAddress(link),
}));

/** The linked website's own icon, or a globe when its image cannot be loaded. */
function SiteIcon({ icon }: { icon: LinkIcon }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className="friend-icon">
      {'image' in icon && !failed ? (
        <img
          src={icon.image}
          alt=""
          width="27"
          height="27"
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
        />
      ) : (
        <Icon name={'name' in icon ? icon.name : 'globe'} />
      )}
    </span>
  );
}

/** Friends’ websites. */
export default function Friends() {
  if (!friends.length) return null;
  return (
    <section className="friends journal-width" id="friends" aria-labelledby="friends-title">
      <h2 className="part-title" id="friends-title">
        Friends
      </h2>
      <ul>
        {friends.map((friend) => (
          <li key={friend.url}>
            <a href={friend.url.trim()} target="_blank" rel="noopener noreferrer">
              <SiteIcon icon={friend.icon} />
              <span className="friend-words">
                <strong>{friend.name}</strong>
                <small>{friend.address}</small>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
