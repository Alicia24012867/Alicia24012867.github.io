import { useEffect, useState, useRef, useMemo, type PointerEvent } from 'react';
import { useMediaQuery } from '../hooks/useMediaQuery';
import {
  Water,
  waveSpeed,
  batches,
  particleCount,
  example,
  train,
  type Drawing,
  type Sample,
} from './experiments';
import './lab.css';

function Timer({ advance, period }: { advance: () => void; period: number }) {
  const tick = useRef(advance);
  tick.current = advance;
  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden) tick.current();
    }, period);
    return () => clearInterval(timer);
  }, [period]);
  return null;
}

/** Stars over the bay by night, each a point with a round pen. */
const stars = Array.from({ length: 34 }, (_, i) => {
  const x = (i * 263 + 40) % 712,
    y = 8 + ((i * 47) % 78);
  return `M${x} ${y}h0`;
}).join('');

function Ocean({ visible }: { visible: boolean }) {
  const calm = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [running, setRunning] = useState(!calm);
  const [depth, setDepth] = useState(12);
  const [amplitude, setAmplitude] = useState(1.5);
  const [water] = useState(() => {
    const w = new Water();
    for (let i = 0; i < 350; i++) w.step(depth, amplitude);
    return w;
  });
  const [, render] = useState(0);
  const redraw = () => render((n) => n + 1);
  function step() {
    water.step(depth, amplitude);
    redraw();
  }
  function drop(x: number) {
    water.drop(x);
    redraw();
  }
  const surface = Array.from(water.height, (h, i) => i * 4 + ',' + (150 - h * 30).toFixed(1)).join(
    ' ',
  );
  return (
    <>
      <p>
        Tap the water to make a ripple. Try a deeper bay and watch how far the crests travel between
        the buoys.
      </p>
      {visible && running && <Timer period={50} advance={step} />}
      <svg
        className="lab-view lab-sea"
        viewBox="0 0 720 270"
        aria-label="Simulated wave height along 180 metres of water"
        role="img"
        onClick={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          drop((e.clientX - box.left) / box.width);
        }}
      >
        <defs>
          {/* The colours of the day and of the night are in lab.css. */}
          <linearGradient id="sea-air" x2="0" y2="100%">
            <stop />
            <stop offset=".53" />
          </linearGradient>
          <linearGradient id="sea-depth" x2="0" y2="100%">
            <stop />
            <stop offset="1" />
          </linearGradient>
        </defs>
        <rect width="720" height="270" fill="url(#sea-air)" />
        <path className="sea-stars" d={stars} />
        <circle className="sea-sun" cx="585" cy="92" />
        <path
          className="sea-far"
          d="M0 70 Q49 124 90 106 T190 137 Q232 95 295 139 L720 145V270H0Z"
        />
        <path className="sea-near" d="M475 145 Q574 125 608 106T720 60V220H475Z" />
        <path d={'M0 270 L' + surface + 'L720 270Z'} fill="url(#sea-depth)" opacity=".94" />
        <polyline className="sea-foam" points={surface} />
        {[45, 90, 135].map((i) => (
          <g key={i} transform={'translate(' + i * 4 + ',' + (150 - 30 * water.height[i]) + ')'}>
            <path d="M0 0V-34" stroke="#424e68" strokeWidth="2" />
            <path d="M0 -34l18 5-18 7" fill="#de6550" />
            <ellipse rx="9" ry="5" fill="#ffbd69" />
          </g>
        ))}
        {Array.from({ length: 5 }, (_, i) => (
          <text
            key={i}
            x={i === 0 ? 16 : i === 4 ? 704 : i * 180}
            y="252"
            textAnchor={i === 0 ? 'start' : i === 4 ? 'end' : 'middle'}
            fill="white"
            fontSize="18"
          >
            {45 * i} m
          </text>
        ))}
      </svg>
      <div className="lab-sliders">
        <label>
          Depth · {depth} m
          <input
            type="range"
            min="2"
            max="25"
            value={depth}
            onChange={(e) => setDepth(+e.target.value)}
          />
        </label>
        <label>
          Wave height at source · ±{amplitude} m
          <input
            type="range"
            min="0"
            max="2"
            step=".1"
            value={amplitude}
            onChange={(e) => setAmplitude(+e.target.value)}
          />
        </label>
      </div>
      <div className="lab-controls">
        <button className="primary" onClick={() => setRunning(!running)}>
          {running ? 'Pause' : 'Play'}
        </button>
        <button
          onClick={() => {
            setRunning(false);
            step();
          }}
        >
          Step
        </button>
        <button onClick={() => drop(0.5)}>Drop a pebble</button>
      </div>
      <p className="lab-detail">
        Wave speed ≈ {waveSpeed(depth).toFixed(1)} m/s. Every 0.05 s a finite difference solver uses
        the height at each point and its two neighbours to advance the shallow-water wave equation.
        Speed grows with the square root of depth.
      </p>
    </>
  );
}

function Particles({ visible }: { visible: boolean }) {
  const [power, setPower] = useState(1);
  const [step, setStep] = useState(0);
  const [running, setRunning] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const warps = 2 ** power;
  const total = batches(warps);
  const done = step * 32 * warps;
  const finished = step === total;
  useEffect(() => {
    const context = canvas.current?.getContext('2d');
    if (!context) return;
    context.clearRect(0, 0, 960, 480);
    for (let i = 0; i < particleCount; i++) {
      // Each block of 32 adjacent lights is one warp.
      const x = (i % 64) * 15 + 7.5,
        y = Math.floor(i / 64) * 15 + 7.5;
      const active = i >= done && i < done + 32 * warps;
      const color = i < done ? '#79ecf7' : active ? '#ffce83' : '#5a749b';
      if (active || i < done) {
        context.fillStyle = color + '25';
        context.beginPath();
        context.arc(x, y, 7, 0, Math.PI * 2);
        context.fill();
      }
      context.beginPath();
      context.fillStyle = color;
      context.arc(x, y, active ? 5 : i < done ? 3.5 : 2, 0, Math.PI * 2);
      context.fill();
    }
  }, [warps, done]);
  function advance() {
    setStep((n) => Math.min(n + 1, total));
    if (step + 1 >= total) setRunning(false);
  }
  return (
    <>
      <p>
        One thread lights one particle. Gold marks the next batch, blue the finished work. How many
        steps will it take to light all 2,048?
      </p>
      {visible && running && !finished && <Timer advance={advance} period={225} />}
      <canvas
        className="lab-view lab-particles"
        ref={canvas}
        width={960}
        height={480}
        role="img"
        aria-label={done + ' of 2048 particles lit'}
      />
      <div className="lab-sliders">
        <label>
          {warps} parallel {warps === 1 ? 'warp' : 'warps'} · {32 * warps} threads
          <input
            type="range"
            min="0"
            max="5"
            value={power}
            aria-valuetext={warps + ' warps'}
            onChange={(e) => {
              setPower(+e.target.value);
              setStep(0);
              setRunning(false);
            }}
          />
        </label>
        <p>
          {done.toLocaleString('en')} lit · Step {step} of {total}
        </p>
      </div>
      <div className="lab-controls">
        <button
          className="primary"
          onClick={() => {
            if (finished) setStep(0);
            setRunning(!running);
          }}
        >
          {finished ? 'Replay' : running ? 'Pause' : 'Run'}
        </button>
        <button
          disabled={finished}
          onClick={() => {
            setRunning(false);
            advance();
          }}
        >
          Step
        </button>
        <button
          onClick={() => {
            setStep(0);
            setRunning(false);
          }}
        >
          Reset
        </button>
      </div>
      <p className="lab-detail">
        An idealised GPU simulation. Each warp groups 32 threads. Doubling the parallel warps halves
        the steps here. Real hardware also spends time moving data and scheduling work.
      </p>
    </>
  );
}

const seeds: Sample[] = [
  { drawing: example(false), cross: false },
  { drawing: example(true), cross: true },
];
function Sketch() {
  const [samples, setSamples] = useState(seeds);
  const [drawing, setDrawing] = useState<Drawing>([]);
  const [trained, setTrained] = useState<Sample[]>([]);
  const network = useMemo(() => (trained.length ? train(trained) : null), [trained]);
  const active = useRef<number | null>(null);
  const crosses = samples.filter((s) => s.cross).length;
  const circles = samples.length - crosses;
  const ready = drawing.some((stroke) => stroke.length > 1);
  const score = network && ready ? network(drawing) : null;
  function draw(e: PointerEvent<SVGSVGElement>, start = false) {
    if (start && e.isPrimary) {
      e.currentTarget.setPointerCapture(e.pointerId);
      active.current = e.pointerId;
    }
    if (active.current !== e.pointerId) return;
    const box = e.currentTarget.getBoundingClientRect();
    const clamp = (v: number) => Math.max(0, Math.min(240, v));
    const point = {
      x: clamp((240 * (e.clientX - box.left)) / box.width),
      y: clamp((240 * (e.clientY - box.top)) / box.height),
    };
    setDrawing((old) =>
      start ? [...old, [point]] : [...old.slice(0, -1), [...(old.at(-1) ?? []), point]],
    );
  }
  function add(cross: boolean) {
    setSamples([...samples, { drawing, cross }]);
    setDrawing([]);
  }
  return (
    <>
      <p>
        Draw a circle or a cross and label it. Train on your sketches plus two starter examples,
        then draw a new shape to test the network.
      </p>
      <div className="sketch-area">
        <div>
          <svg
            viewBox="0 0 240 240"
            role="img"
            aria-label="Drawing pad for a circle or cross"
            onPointerDown={(e) => draw(e, true)}
            onPointerMove={(e) => draw(e)}
            onLostPointerCapture={() => (active.current = null)}
          >
            {drawing.map((stroke, i) => (
              <polyline
                key={i}
                points={stroke.map(({ x, y }) => x + ',' + y).join(' ')}
                fill="none"
                stroke="#2c669b"
                strokeLinejoin="round"
                strokeWidth="8"
                strokeLinecap="round"
              />
            ))}
          </svg>
          <div className="lab-controls">
            <button onClick={() => setDrawing([])}>Clear</button>
            <button onClick={() => setDrawing(example(false, 0.84))}>Try ○</button>
            <button onClick={() => setDrawing(example(true))}>Try ×</button>
          </div>
        </div>
        <div>
          <p>
            {circles} {circles === 1 ? 'circle' : 'circles'} · {crosses}{' '}
            {crosses === 1 ? 'cross' : 'crosses'}
          </p>
          <div className="lab-controls">
            <button disabled={!ready} onClick={() => add(false)}>
              Add circle
            </button>
            <button disabled={!ready} onClick={() => add(true)}>
              Add cross
            </button>
          </div>
          <div className="lab-controls">
            <button
              className="primary"
              disabled={samples === trained}
              onClick={() => setTrained(samples)}
            >
              Train on {samples.length}
            </button>
            <button
              onClick={() => {
                setSamples(seeds);
                setDrawing([]);
                setTrained([]);
              }}
            >
              Reset
            </button>
          </div>
          <p role="status">
            {score !== null
              ? (score > 0.5 ? 'Cross' : 'Circle') +
                ' · ' +
                Math.round(Math.max(score, 1 - score) * 100) +
                '% model score'
              : network
                ? 'Trained on ' + trained.length + '. Draw to test.'
                : 'Waiting for training'}
          </p>
          <div className="prediction">
            <i style={{ width: (score ?? 0.5) * 100 + '%' }} />
          </div>
          <div className="score-key">
            <span>Circle</span>
            <span>Cross</span>
          </div>
        </div>
      </div>
      <p className="lab-detail">
        A 12 × 12 grid feeds eight hidden neurons and one output. Training adjusts the weights over
        60 passes. The model only knows two shapes and can be confident about a bad guess. Drawings
        stay in this session.
      </p>
    </>
  );
}
const tests = [
  ['Ocean waves', Ocean],
  ['GPU particles', Particles],
  ['Neural network', Sketch],
] as const;
export default function Laboratory() {
  const [index, setIndex] = useState(0);

  return (
    <>
      <div className="room-options">
        {tests.map(([title], i) => (
          <button key={title} aria-pressed={index === i} onClick={() => setIndex(i)}>
            {title}
          </button>
        ))}
      </div>
      {tests.map(([, Experiment], i) => (
        <div key={i} hidden={i !== index}>
          <Experiment visible={index === i} />
        </div>
      ))}
    </>
  );
}
