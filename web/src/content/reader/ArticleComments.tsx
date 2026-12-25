import Conversation from '../../comments/Conversation';
import { articlePath, type Collection } from '../urls';
import { commentIdentity } from './comments';

/** What readers say about a document, after its end. */
export default function ArticleComments({
  collection,
  slug,
}: {
  collection: Collection;
  slug: string;
}) {
  const { term, backlink } = commentIdentity(collection, slug);
  return (
    <section id="comments" className="article-comments" aria-labelledby="comments-title">
      <h2 id="comments-title">Leave a thought</h2>
      <p>Questions, ideas, or a little hello.</p>
      <Conversation
        what="Comments"
        opening="Loading comments…"
        term={term}
        backlink={backlink}
        thread={term}
        back={`${articlePath(collection, slug)}#comments`}
        words={{
          noun: 'comment',
          send: 'Post',
          placeholder: 'Say something about this…',
          empty: 'No comments yet. Yours could be the first.',
        }}
      />
    </section>
  );
}
