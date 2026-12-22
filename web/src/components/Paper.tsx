import '../styles/paper.css';

/** The paper plane that crosses the homepage (home/Flight.tsx), its nose to the right. */
export const PaperPlane = () => (
  <svg className="folded-paper" viewBox="0 0 64 48" aria-hidden="true">
    <path className="is-half-lit" d="M62 18.5 3 9l14 11.4Z" />
    <path className="is-tipped" d="m3 9 4.9 4 11.5-1.4Z" />
    <path className="is-inside" d="M62 18.5 17 20.4 22.5 33Z" />
    <path className="is-lit" d="M62 18.5 26 25 13 42.5Z" />
  </svg>
);

/**
 * The paper boat, its bow to the right: it sails along the header as an article is read
 * (content/reader/ReadingProgress.tsx), and lies on the sea at the end of a page (sky/Shore.tsx).
 */
export const PaperBoat = ({ className = '' }: { className?: string }) => (
  <svg className={`folded-paper ${className}`} viewBox="0 0 64 41" aria-hidden="true">
    <path className="is-inside" d="M3 15 20 19.5H45L61 13 46 27H19Z" />
    <path className="is-lit" d="M33 2.5 21 24l12.5 3.5Z" />
    <path className="is-in-shade" d="m33 2.5 12 21-11.5 4Z" />
    <path className="is-tipped" d="m33 2.5-3.4 6.1h6.8Z" />
    <path className="is-lit" d="M3 15 17 38.5h31.5L61 13 47 24.5l-13.5 3-14.5-3Z" />
    <path className="is-half-lit" d="m3 15 16 9.5 14.5 3-1.5 11H17Z" />
  </svg>
);
