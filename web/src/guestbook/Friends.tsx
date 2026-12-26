import '../content/entry.css';
import Part from '../components/layout/Part';
import { friendLinks, linkAddress, visibleLinks } from '../config/links';

// The configuration is static, so empty entries are dropped once.
const friends = visibleLinks(friendLinks);

/** Friends’ websites, a line for each. */
export default function Friends() {
  if (!friends.length) return null;
  return (
    <Part id="friends" title="Friends">
      <ul className="entries">
        {friends.map((friend) => (
          <li className="entry" key={friend.url}>
            <h3>
              <a href={friend.url.trim()} target="_blank" rel="noopener noreferrer">
                {friend.name}
              </a>
            </h3>
            <p className="entry-day">{linkAddress(friend)}</p>
          </li>
        ))}
      </ul>
    </Part>
  );
}
