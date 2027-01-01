import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Icon from '../components/Icon';
import { address, postcards, type PostcardPicture } from '../config/postcards';
import { profile } from '../config/profile';
import { takeFocus } from '../focus';
import { weatherNow } from '../sky/weather';
import { dayOf, keepDraft, limits, mailOf, readDraft, writtenAt, type Draft } from './draft';
import { drawBoth, drawPicture, drawWriting, hand, height, width, type Fonts } from './draw';
import { paintings } from './paintings';
import Pen from './Pen';
import Stamp, { stampOf } from './Stamp';
import './postcard.css';

type Art = { picture: PostcardPicture; painting?: HTMLImageElement; stamp?: HTMLImageElement };
type Field = 'words' | 'name';

const store = () => {
  try {
    return window.sessionStorage;
  } catch {
    return undefined;
  }
};
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const pageFonts = (): Fonts => {
  const style = getComputedStyle(document.documentElement);
  const stack = (name: string) => style.getPropertyValue(name).trim() || 'sans-serif';
  return { body: stack('--font-body'), display: stack('--font-display') };
};
const load = async (src: string) => {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
};
/** The painting of a card and its stamp; whatever cannot be had stays blank. */
async function artOf(picture: PostcardPicture): Promise<Art> {
  const { src } = paintings[picture];
  const [painting, stamp] = await Promise.all([
    load(src)
      .catch(() => load(src.replace('.avif', '.webp')))
      .catch(() => undefined),
    load(stampOf(picture).large).catch(() => undefined),
  ]);
  return { picture, painting, stamp };
}
const lineOf = (picture: PostcardPicture) => postcards.find(({ stamp }) => stamp === picture)!.line;

/**
 * A postcard to write: a stamp is chosen, and with it the painting it was cut from; the words
 * appear on the back as they are typed, under a pen; then the mark comes down on the stamp, and the
 * card can be kept, shared or sent. Nothing leaves the browser before the visitor sends it.
 */
export default function Postcard() {
  const [draft, setDraft] = useState(() => readDraft(store()));
  const [turned, setTurned] = useState(false);
  const [field, setField] = useState<Field>();
  const [art, setArt] = useState<Art>({ picture: draft.picture });
  const [date, setDate] = useState(() => new Date());
  const [weather, setWeather] = useState(() => weatherNow().name);
  const [stamped, setStamped] = useState(false);
  const [asked, setAsked] = useState(false);
  const [kept, setKept] = useState<{ url: string; file: File }>();
  const card = useRef<HTMLDivElement>(null);
  const front = useRef<HTMLCanvasElement>(null);
  const back = useRef<HTMLCanvasElement>(null);
  const pen = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLTextAreaElement>(null);
  const send = useRef<HTMLDivElement>(null);
  // How far down the mark is, and how to draw the back with it there.
  const mark = useRef(0);
  const ready = useRef(Promise.resolve());
  const redraw = useRef(() => {});

  const change = (part: Partial<Draft>) => {
    const next = { ...draft, ...part };
    setDraft(next);
    setAsked(false);
    keepDraft(store(), next);
  };

  // A card with another picture is laid down once the picture is there.
  useEffect(() => {
    let current = true;
    void artOf(draft.picture).then((next) => {
      if (!current) return;
      setArt(next);
      if (!still())
        card.current?.animate(
          [{ opacity: 0, transform: 'translateY(-18px) rotate(-2.5deg) scale(1.03)' }, {}],
          { duration: 520, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1.1)' },
        );
    });
    return () => {
      current = false;
    };
  }, [draft.picture]);

  useLayoutEffect(() => {
    const fonts = pageFonts();
    const written = writtenAt(date, weather);
    const line = lineOf(art.picture);
    let current = true;
    const draw = () => {
      const sides = [front.current?.getContext('2d'), back.current?.getContext('2d')];
      if (!current || !sides[0] || !sides[1]) return;
      drawPicture(sides[0], { painting: art.painting, at: paintings[art.picture].at, line }, fonts);
      redraw.current = () => {
        const ends = drawWriting(
          sides[1]!,
          { ...draft, stamp: art.stamp, to: profile.name, address, written, date },
          fonts,
          mark.current,
        );
        const { x, y } = ends[field ?? 'words'];
        pen.current?.style.setProperty('--x', String(x / width));
        pen.current?.style.setProperty('--y', String(y / height));
      };
      redraw.current();
    };
    draw();
    // A script or a letter that no page has shown yet comes a moment later.
    const hands = [draft.words, draft.name, line, profile.name, ...address].filter(Boolean);
    const faces = [
      [`400 24px ${fonts.body}`, written.join(' ')],
      [`500 21px ${fonts.body}`, 'NYMPHILIA.COM'],
      [`600 9px ${fonts.body}`, 'NYMPHILIA · UNDER ONE SKY'],
      ...hands.map((text) => [hand(fonts, 40, text), text] as const),
    ] as const;
    const missing = faces.filter(([font, text]) => !document.fonts.check(font, text));
    ready.current = missing.length
      ? Promise.allSettled(missing.map(([font, text]) => document.fonts.load(font, text))).then(
          draw,
        )
      : Promise.resolve();
    return () => {
      current = false;
    };
  }, [art, date, draft, field, weather]);

  // The mark comes down on the stamp once the card has turned to it.
  useEffect(() => {
    if (!stamped) return;
    // What was pressed is gone, and the ways to send the card are in its place.
    send.current?.scrollIntoView({ block: 'nearest', behavior: still() ? 'instant' : 'smooth' });
    takeFocus(send.current?.querySelector('a'), { preventScroll: true });
    if (still()) {
      mark.current = 1;
      redraw.current();
      return;
    }
    let frame = 0;
    const begins = performance.now() + 620;
    const fall = (now: number) => {
      const passed = Math.min(1, Math.max(0, (now - begins) / 260));
      if (passed) {
        mark.current = passed ** 2;
        redraw.current();
      }
      if (passed < 1) frame = requestAnimationFrame(fall);
      else
        card.current?.animate([{}, { scale: '0.985' }, {}], { duration: 260, easing: 'ease-out' });
    };
    frame = requestAnimationFrame(fall);
    return () => cancelAnimationFrame(frame);
  }, [stamped]);

  // The picture to keep is drawn once the mark is dry, and again after a change.
  useEffect(() => {
    if (!stamped) return;
    // What was drawn before is another card.
    setKept(undefined);
    let url = '';
    let current = true;
    const timer = window.setTimeout(async () => {
      await ready.current;
      if (!current) return;
      mark.current = 1;
      redraw.current();
      const night = document.documentElement.dataset.theme === 'night';
      const blob = await drawBoth([front.current!, back.current!], pageFonts(), night).catch(
        () => undefined,
      );
      if (!blob || !current) return;
      url = URL.createObjectURL(blob);
      const file = new File([blob], `postcard-${dayOf(date)}.jpg`, { type: blob.type });
      setKept({ url, file });
    }, 1000);
    return () => {
      current = false;
      window.clearTimeout(timer);
      if (url) URL.revokeObjectURL(url);
    };
  }, [stamped, art, date, draft, weather]);

  const writeIn = (next: Field) => ({
    onFocus: () => {
      setField(next);
      setTurned(true);
    },
    onBlur: () => setField(undefined),
  });
  const stamp = () => {
    if (!draft.words.trim()) {
      setAsked(true);
      words.current?.focus();
      return;
    }
    setTurned(true);
    setField(undefined);
    setDate(new Date());
    setWeather(weatherNow().name);
    setStamped(true);
  };
  const canShare =
    !!kept &&
    typeof navigator.share === 'function' &&
    !!navigator.canShare?.({ files: [kept.file] });
  const share = () =>
    // Closing the share sheet leaves the card where it was.
    navigator.share({ files: [kept!.file], title: 'A postcard to Alicia' }).catch(() => {});
  const left = limits.words - draft.words.length;

  return (
    <div className="postcard">
      <div className="postcard-stage">
        <div className="postcard-card" ref={card} data-turned={turned || undefined}>
          <div className="postcard-turns" onClick={() => setTurned(!turned)}>
            <canvas
              ref={front}
              width={width}
              height={height}
              role="img"
              aria-label={`The picture on the card: ${lineOf(art.picture)}`}
              aria-hidden={turned}
            />
            <div className="postcard-back" aria-hidden={!turned}>
              <canvas
                ref={back}
                width={width}
                height={height}
                role="img"
                aria-label={'The back of the card' + (stamped ? ', stamped and marked' : '')}
              />
              <div className="postcard-hand" ref={pen} data-writes={field}>
                <Pen />
              </div>
            </div>
          </div>
        </div>
        <button type="button" className="postcard-turn" onClick={() => setTurned(!turned)}>
          <Icon name="repeat" />
          {turned ? 'See the picture' : 'Turn it over'}
        </button>
      </div>
      <form
        className="postcard-form"
        onSubmit={(event) => {
          event.preventDefault();
          stamp();
        }}
      >
        <fieldset>
          <legend>A stamp, and the painting it was cut from</legend>
          <div className="postcard-stamps">
            {postcards.map(({ stamp: picture, line }) => (
              <label key={picture}>
                <input
                  type="radio"
                  name="stamp"
                  className="visually-hidden"
                  checked={draft.picture === picture}
                  onChange={() => {
                    setTurned(false);
                    change({ picture });
                  }}
                />
                <Stamp picture={picture} alt={line} />
              </label>
            ))}
          </div>
        </fieldset>
        <label className="postcard-field">
          <span>
            Your words
            {left < 60 && <small aria-live="polite">{left} letters left</small>}
          </span>
          <textarea
            ref={words}
            rows={5}
            maxLength={limits.words}
            placeholder="Dear Alicia, …"
            value={draft.words}
            aria-describedby={asked ? 'postcard-asked' : undefined}
            onChange={(event) => change({ words: event.target.value })}
            {...writeIn('words')}
          />
          {asked && (
            <small id="postcard-asked" role="alert">
              A few words first, and then the stamp.
            </small>
          )}
        </label>
        <label className="postcard-field">
          <span>Signed</span>
          <input
            type="text"
            maxLength={limits.name}
            placeholder="Your name"
            autoComplete="off"
            value={draft.name}
            onChange={(event) => change({ name: event.target.value })}
            {...writeIn('name')}
          />
        </label>
        {stamped ? (
          <div className="postcard-send" ref={send}>
            <p role="status">Stamped, and ready to go.</p>
            <div>
              <a
                className="button button-primary"
                href={mailOf(draft, writtenAt(date, weather), profile.email)}
              >
                <Icon name="mail" />
                Email it
              </a>
              <a
                className="button button-ghost"
                href={kept?.url}
                download={kept?.file.name}
                aria-disabled={!kept}
                onClick={(event) => !kept && event.preventDefault()}
              >
                <Icon name="down" />
                Save it
              </a>
              {canShare && (
                <button type="button" className="button button-ghost" onClick={share}>
                  <Icon name="share" />
                  Share it
                </button>
              )}
            </div>
            <small>The email carries your words. Add the saved card to it, if you like.</small>
          </div>
        ) : (
          <div className="postcard-send">
            <button type="submit" className="button button-primary">
              <Icon name="check" />
              Stamp it
            </button>
            <small>What you write stays in this tab until you send it.</small>
          </div>
        )}
      </form>
    </div>
  );
}
