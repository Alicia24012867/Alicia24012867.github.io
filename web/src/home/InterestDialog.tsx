import { useEffect, useRef, useState } from 'react';
import Icon from '../components/Icon';
import type { Interest } from '../config/interests';
import { takeFocus } from '../focus';
import InterestArtwork from './InterestArtwork';

export default function InterestDialog({
  interest,
  close,
}: {
  interest: Interest | null;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  // Its words stay while it sinks away.
  const [shown, setShown] = useState(interest);
  if (interest && interest !== shown) setShown(interest);
  useEffect(() => {
    const dialog = ref.current;
    if (!interest || !dialog) return;
    dialog.showModal();
    takeFocus(document.activeElement);
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      dialog.close();
      document.body.style.overflow = oldOverflow;
    };
  }, [interest]);

  return (
    <dialog
      ref={ref}
      className="interest-dialog"
      aria-labelledby="interest-title"
      onCancel={close}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const rect = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        )
          close();
      }}
    >
      {shown && (
        <>
          <button className="icon-button dialog-close" aria-label="Close details" onClick={close}>
            <Icon name="close" />
          </button>
          {/* The card's drawing, drawn once more. */}
          <div className={`interest-visual is-${shown.id}`} data-arrive="here" key={shown.id}>
            <InterestArtwork kind={shown.id} />
          </div>
          <div className="interest-details">
            <span className="eyebrow">EXPLORING / {shown.number}</span>
            <h2 id="interest-title">{shown.title}</h2>
            <p className="dialog-subtitle">{shown.subtitle}</p>
            <p>{shown.detail}</p>
            <h3>Questions to explore</h3>
            <ul>
              {shown.topics.map((topic) => (
                <li key={topic}>{topic}</li>
              ))}
            </ul>
            <h3>Explore further</h3>
            <div className="resource-links">
              {shown.links.map((link) => (
                <a key={link.url} href={link.url} target="_blank" rel="noreferrer">
                  {link.label}
                  <Icon name="arrow" className="diagonal-arrow" />
                </a>
              ))}
            </div>
            <p className="dialog-note">
              These are the topics I am learning about. Always happy to exchange ideas.
            </p>
          </div>
        </>
      )}
    </dialog>
  );
}
