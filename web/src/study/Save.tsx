import { useState, useSyncExternalStore } from 'react';
import Icon from '../components/Icon';
import { collectionKey, identity, readCollection, toggle, type Keepsake } from './collection';
import './save.css';

const changed = 'journal-change';
function subscribe(refresh: () => void) {
  window.addEventListener('storage', refresh);
  window.addEventListener(changed, refresh);
  return () => {
    window.removeEventListener('storage', refresh);
    window.removeEventListener(changed, refresh);
  };
}
let cached: string | null | undefined;
let contents: Keepsake[] = [];
function snapshot() {
  try {
    const raw = localStorage.getItem(collectionKey);
    if (raw !== cached) {
      contents = readCollection(raw);
      cached = raw;
    }
    return contents;
  } catch {
    return null;
  }
}
export const useCollection = () => useSyncExternalStore(subscribe, snapshot);

export default function Save({ item, remove = false }: { item: Keepsake; remove?: boolean }) {
  const items = useCollection();
  const saved = items?.some((other) => identity(item) === identity(other)) ?? false;
  const [failed, setFailed] = useState(false);
  const label = (saved ? 'Remove from' : 'Save to') + ' Pressed Flower Journal';
  function press() {
    const current = snapshot();
    try {
      if (!current) throw new Error();
      localStorage.setItem(collectionKey, JSON.stringify(toggle(current, item)));
      window.dispatchEvent(new Event(changed));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }
  return (
    <span className="save-flower" data-no-blossoms="">
      <button
        type="button"
        onClick={press}
        title={label}
        aria-label={remove ? 'Remove ' + item.title : label}
        aria-pressed={saved}
      >
        <Icon name={remove ? 'close' : 'heart'} />
        {!remove && <span>{saved ? 'Saved' : 'Save'}</span>}
      </button>
      {failed && <small role="alert">Can’t update journal. Check browser storage.</small>}
    </span>
  );
}
