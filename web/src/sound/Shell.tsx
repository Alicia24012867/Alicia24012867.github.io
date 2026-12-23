import { useSyncExternalStore } from 'react';
import { sea } from './sounds';
import './shell.css';

/** A shell on the sand. Held to the ear, it has the sea in it, as shells do. */
export default function Shell() {
  const heard = useSyncExternalStore(sea.subscribe, sea.get);
  return (
    <button
      className="shell"
      type="button"
      aria-pressed={heard}
      // Both of the things that it says.
      aria-label="A shell: hold it to your ear, the sea is in it"
      data-arrive=""
      onClick={sea.press}
    >
      <svg viewBox="0 0 76 46" aria-hidden="true">
        <path
          className="shell-body"
          d="M4.5 28.5C7.6 23 11 20.4 14.2 19.4C16.6 14.6 20.4 12 24.8 11.4C29 6.4 36.4 3.8 43.4 5.6C52.4 8 57.6 16.6 55.6 25.6C54.2 32.6 49.6 38.4 43.6 41.2C40.6 38.8 36 37.6 31 37.2C21 36.6 11.6 33.6 4.5 28.5Z"
        />
        <path
          className="shell-lip"
          d="M43.6 41.2C36.6 35 34.4 26.4 37.8 19.6C40.4 14.6 45.6 13 49.4 15.8C53.8 19 53.2 29.4 43.6 41.2Z"
        />
        <path d="M14.2 19.4C16.6 23.4 16.8 29 14.6 33.1M24.8 11.4C29.4 17.6 30.4 28 27 36.8" />
        <path
          className="shell-ridge"
          d="M19 15.6C22 21 22.6 29 20.4 35.2M9.8 22.4C11.4 25 11.6 28 10.6 30.8M31.6 7.6C35 11.6 36 15.6 35.4 19.8M41 5.4C43.4 8 44.2 10.8 43.8 13.4"
        />
        <path className="shell-wave" d="M60.5 13.6C63.6 18.2 63.6 25 60.5 29.8" />
        <path className="shell-wave" d="M65.6 10.2C70 16.8 70 26.6 65.6 33.2" />
      </svg>
      <span className="shell-words" aria-hidden="true">
        {heard ? 'The sea is in it' : 'Hold it to your ear'}
      </span>
    </button>
  );
}
