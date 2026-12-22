/**
 * A wind chime of blown glass with a paper strip, as they hang under the eaves in summer. The bell
 * and the strip are pictures of their own, so that each can swing without being drawn again.
 */
export default function Chime() {
  return (
    <span className="chime" aria-hidden="true">
      <svg className="chime-bell" viewBox="0 0 64 100">
        <path className="chime-thread" d="M32 0v35M32 76v18" />
        <path className="chime-glass" d="M18.4 75.6a22 22 0 1 1 27.2 0c-8 2.6-19 2.6-27.2 0Z" />
        <path
          className="chime-wave"
          d="M13.2 67.6c4-2.6 7.4-2.6 11.2 0s7.4 2.6 11.2 0 7.6-2.8 15.4.2"
        />
        <g className="chime-flower">
          <path d="M37.6 57.4c-3.4-1.6-3.6-6.2.2-7.2 3 1.4 3 5.8-.2 7.2Zm0 0c-3.2 2-7.2-.2-6.6-4.2 3.2-1.2 6.6 1.2 6.6 4.2Zm0 0c.8 3.8-2.6 6.8-6 5.2 0-3.4 2.8-6 6-5.2Zm0 0c3.8.6 5.2 4.8 2.4 7.4-3-1.4-4-5-2.4-7.4Zm0 0c2-3.2 6.6-3 8 .6-2.6 2.2-6.6 2-8-.6Z" />
          <circle cx="37.6" cy="57.4" r="1.5" />
          <path
            className="chime-petal"
            d="M24.6 49.2c-1.4-2.4.6-5 3.4-4.4.4 2.6-1.2 4.4-3.4 4.4Z"
          />
        </g>
        <path className="chime-shine" d="M15.6 55.4c1-5.6 4.4-10 9.2-12.2" />
        <path className="chime-rim" d="M18.4 75.6c8 2.6 19 2.6 27.2 0" />
        <circle className="chime-bead" cx="32" cy="35" r="2.3" />
        <circle className="chime-bead" cx="32" cy="82" r="2.6" />
      </svg>
      <svg className="chime-strip" viewBox="0 0 20 56">
        <path className="chime-paper" d="M2.5 1h15v52.4l-15-2.6Z" />
        <path
          className="chime-ink"
          d="M12.8 9v7.4M12.8 19.6v4.6M12.8 27.4v9.4M7.6 13v5.6M7.6 21.8v9"
        />
        <path className="chime-seal" d="M6 36.4h3.4v3.4H6Z" />
        <path className="chime-thread" d="M10 0v2.6" />
      </svg>
    </span>
  );
}
