import Rainfall from '../sky/Rainfall';
import { Fog } from '../sky/Sky';
import frame from './desk-window.webp';
import './desk-window.css';

/** The weather outside the window over the desk. None of it comes into the room (scripts/window.py). */
export default function DeskWindow() {
  return (
    <>
      <span className="desk-overcast" aria-hidden="true" />
      <span className="desk-window" aria-hidden="true">
        <span className="sky-light">
          <i className="is-rainbow" />
          <Fog />
        </span>
        <Rainfall frame={frame} horizon={237 / 446} />
      </span>
    </>
  );
}
