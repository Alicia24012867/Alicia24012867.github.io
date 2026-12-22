import './painted.css';

/**
 * The picture that the homepage and the page for wrong addresses open with: a girl by the sea,
 * looking into the sky. It begins under the header, and its sky goes on above it, behind the
 * header. In the theme for the night the moon shines on it, and there is light in the town.
 */
export default function Painting({ alt }: { alt: string }) {
  return (
    <div className="painting">
      <i className="painting-above" />
      <img
        src={`${import.meta.env.BASE_URL}images/summer-sky.webp`}
        alt={alt}
        fetchPriority="high"
        width="1536"
        height="1024"
      />
      <i className="moonlight" />
      <i className="moonlight is-on-the-sky" />
    </div>
  );
}
