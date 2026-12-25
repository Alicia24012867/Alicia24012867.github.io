import { useRef, type ReactNode } from 'react';
import Icon from '../components/Icon';
import { comments } from '../config/comments';
import { features } from '../config/features';
import { useCommentWidget } from '../hooks/useCommentWidget';
import { useNearLoad } from '../hooks/useNearLoad';
import type { Words } from './CommentThread';

type Props = {
  /** What it is, as a sentence begins: Comments, or The guestbook. */
  what: string;
  /** What is said until it is there. */
  opening: string;
  /** Its name among the discussions on GitHub, and the address that the discussion gives. */
  term: string;
  backlink: string;
  /** Its name on the blog's own server, where signing in there comes back to, and its words. */
  thread: string;
  back: string;
  words: Words;
};

/**
 * What readers write. It is a discussion on GitHub, which giscus shows, until the blog's own
 * comments are on (config/features.ts). Either is fetched only once the reader is near.
 */
export default function Conversation(props: Props) {
  return features.comments ? <OwnThread {...props} /> : <Discussion {...props} />;
}

const loadThread = () => import('./CommentThread').then(({ default: Thread }) => Thread);

function OwnThread({ what, opening, thread, back, words }: Props) {
  const place = useRef<HTMLDivElement>(null);
  const { value: Thread, failed, offline } = useNearLoad(place, loadThread);
  return (
    <div className="conversation" ref={place}>
      {Thread ? (
        <Thread key={thread} thread={thread} back={back} words={words} />
      ) : (
        <Waiting what={what} opening={opening} failed={failed} offline={offline} />
      )}
    </div>
  );
}

/** The way to the discussion itself is told only where it does not come up here. */
function Discussion({ what, opening, term, backlink }: Props) {
  const place = useRef<HTMLDivElement>(null);
  const { Widget, ready, failed, late, offline, theme } = useCommentWidget(place, backlink);
  return (
    <div className="conversation" ref={place} data-waits={ready ? undefined : ''}>
      {Widget && (
        <Widget
          key={term}
          {...comments}
          mapping="specific"
          term={term}
          strict="1"
          reactionsEnabled="1"
          emitMetadata="0"
          inputPosition="top"
          theme={theme}
          loading="lazy"
        />
      )}
      {!ready && (
        <Waiting what={what} opening={opening} failed={failed} offline={offline}>
          {(failed || late) && (
            <a
              className="more-link"
              href={`https://github.com/${comments.repo}/discussions?discussions_q=${encodeURIComponent(term)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Open on GitHub <span aria-hidden="true">↗</span>
            </a>
          )}
        </Waiting>
      )}
    </div>
  );
}

/** What stands in its place until it is there. */
function Waiting({
  what,
  opening,
  failed,
  offline,
  children,
}: Pick<Props, 'what' | 'opening'> & {
  failed: boolean;
  offline: boolean;
  children?: ReactNode;
}) {
  return (
    <div className="conversation-waits" role="status">
      <Icon name="cloud" />
      <p>
        {failed
          ? `${what} couldn’t load.`
          : offline
            ? `${what} will load once you’re back online.`
            : opening}
      </p>
      {failed && (
        <button type="button" className="more-link" onClick={() => window.location.reload()}>
          Try again
        </button>
      )}
      {children}
    </div>
  );
}
