/** How the sounds of the pages (sounds.ts) are made: out of tones and noise, with no recordings. */

const chance = (from: number, to: number) => from + Math.random() * (to - from);

/** Noise for both ears, a few seconds of it, to be heard over and over. */
function noiseOf(context: AudioContext, seconds: number, shape = (_part: number) => 1) {
  const length = Math.round(context.sampleRate * seconds);
  const buffer = context.createBuffer(2, length, context.sampleRate);
  for (const ear of [0, 1]) {
    const samples = buffer.getChannelData(ear);
    for (let i = 0; i < length; i++) samples[i] = (Math.random() * 2 - 1) * shape(i / length);
  }
  return buffer;
}

interface Room {
  /** Where sounds go out, and where they go to be heard again from all sides. */
  out: GainNode;
  echo: ConvolverNode;
  noise: AudioBuffer;
}
const rooms = new WeakMap<AudioContext, Room>();
function roomOf(context: AudioContext) {
  let room = rooms.get(context);
  if (!room) {
    const out = new GainNode(context, { gain: 0.9 });
    const echo = new ConvolverNode(context, {
      buffer: noiseOf(context, 2.2, (part) => (1 - part) ** 3.4),
    });
    out.connect(context.destination);
    echo.connect(new GainNode(context, { gain: 0.5 })).connect(out);
    room = { out, echo, noise: noiseOf(context, 7) };
    rooms.set(context, room);
  }
  return room;
}

// The overtones of a small bell of glass: how far over its tone, how loud, and how long they ring.
const glass = [
  [1, 1, 1.7],
  [2.32, 0.4, 0.9],
  [2.94, 0.13, 0.6],
  [4.25, 0.24, 0.42],
  [6.63, 0.1, 0.16],
] as const;
/** G, A, B, D and E, two octaves over the middle of a piano and more: any two go together. */
const scale = [1568, 1760, 1975.5, 2349.3, 2637];

function strike(context: AudioContext, at: number, tone: number, loud: number, side: number) {
  const { out, echo } = roomOf(context);
  const place = new StereoPannerNode(context, { pan: side });
  place.connect(out);
  place.connect(echo);
  for (const [over, part, rings] of glass) {
    const wave = new OscillatorNode(context, { frequency: tone * over, detune: chance(-6, 6) });
    const level = new GainNode(context, { gain: 0 });
    level.gain.setValueAtTime(0, at);
    level.gain.linearRampToValueAtTime(loud * part, at + 0.002);
    level.gain.exponentialRampToValueAtTime(0.00005, at + rings);
    wave.connect(level).connect(place);
    wave.start(at);
    wave.stop(at + rings);
  }
}
/** The clapper strikes where the chime turns in its swing (DrawnLine.tsx), ever more softly. */
export function ringChime(context: AudioContext) {
  let tone = Math.floor(chance(0, scale.length));
  [0.06, 0.4, 0.74, 1.13, 1.62, 2.24].forEach((after, turn) => {
    if (turn > 2 && Math.random() < 0.25) return;
    const at = context.currentTime + after + chance(-0.04, 0.05);
    strike(context, at, scale[tone]!, 0.085 * 0.72 ** turn, turn % 2 ? 0.3 : -0.3);
    // The next is one of its neighbours.
    tone = (tone + (Math.random() < 0.5 ? 1 : scale.length - 1)) % scale.length;
  });
}

/** A flat stone touches the water: a drop's rising note, and a little spray. */
export function plip(context: AudioContext, hop: number, side: number) {
  const { out, echo, noise } = roomOf(context);
  const at = context.currentTime + 0.005;
  const place = new StereoPannerNode(context, { pan: side });
  place.connect(out);
  place.connect(echo);
  const loud = 0.2 * 0.86 ** hop;
  const tone = 420 + hop * 46 + chance(-30, 30);
  const drop = new OscillatorNode(context, { frequency: tone });
  drop.frequency.setValueAtTime(tone, at);
  drop.frequency.exponentialRampToValueAtTime(tone * 2.3, at + 0.075);
  const spray = new AudioBufferSourceNode(context, { buffer: noise });
  const thin = new BiquadFilterNode(context, { type: 'bandpass', frequency: 2600, Q: 0.8 });
  for (const [source, level, rings] of [
    [drop, loud, 0.17],
    [spray.connect(thin), loud * 0.5, 0.09],
  ] as const) {
    const fades = new GainNode(context, { gain: level });
    fades.gain.setValueAtTime(level, at);
    fades.gain.exponentialRampToValueAtTime(0.0001, at + rings);
    source.connect(fades).connect(place);
  }
  drop.start(at);
  drop.stop(at + 0.2);
  spray.start(at, chance(0, 6), 0.1);
}

/** A firework, far away over the water: seen first and then heard, with a crackle after it. */
export function boom(context: AudioContext, side: number) {
  const { out, echo, noise } = roomOf(context);
  const at = context.currentTime + 0.55;
  const place = new StereoPannerNode(context, { pan: side });
  place.connect(out);
  place.connect(echo);
  const deep = new OscillatorNode(context, { frequency: 92 });
  deep.frequency.setValueAtTime(92, at);
  deep.frequency.exponentialRampToValueAtTime(38, at + 0.35);
  const air = new AudioBufferSourceNode(context, { buffer: noise });
  const low = new BiquadFilterNode(context, { type: 'lowpass', frequency: 520 });
  for (const [source, level, rings] of [
    [deep, 0.3, 0.6],
    [air.connect(low), 0.34, 0.45],
  ] as const) {
    const fades = new GainNode(context, { gain: 0 });
    fades.gain.setValueAtTime(0, at);
    fades.gain.linearRampToValueAtTime(level, at + 0.012);
    fades.gain.exponentialRampToValueAtTime(0.0001, at + rings);
    source.connect(fades).connect(place);
  }
  deep.start(at);
  deep.stop(at + 0.7);
  air.start(at, chance(0, 6), 0.5);
  for (let i = 0; i < 16; i++) {
    const crackle = new AudioBufferSourceNode(context, { buffer: noise });
    const thin = new BiquadFilterNode(context, { type: 'bandpass', frequency: chance(2200, 5200) });
    const level = new GainNode(context, { gain: chance(0.008, 0.035) });
    crackle.connect(thin).connect(level).connect(place);
    crackle.start(at + 0.5 + chance(0, 1.3) ** 1.3, chance(0, 6), chance(0.006, 0.02));
  }
}

export interface Sea {
  soften(softly: boolean): void;
  close(): void;
}
/**
 * The sea: a murmur far out, and waves that swell, break and draw back over the sand with a hiss,
 * no two alike. As in a real shell it is narrow and hollow at first, and then it opens.
 */
export function openSea(context: AudioContext, softly: boolean): Sea {
  const { out, noise } = roomOf(context);
  const now = context.currentTime;
  const water = new AudioBufferSourceNode(context, { buffer: noise, loop: true });
  const level = new GainNode(context, { gain: 0 });
  const shell = new BiquadFilterNode(context, { type: 'lowpass', frequency: 380, Q: 4 });
  shell.frequency.setValueAtTime(380, now);
  shell.frequency.setValueAtTime(380, now + 0.9);
  shell.frequency.exponentialRampToValueAtTime(12_000, now + 4);
  shell.Q.setTargetAtTime(0.4, now + 1.2, 0.9);
  shell.connect(level).connect(out);

  const layer = (options: BiquadFilterOptions, gain: number) => {
    const filter = new BiquadFilterNode(context, options);
    const loud = new GainNode(context, { gain });
    water.connect(filter).connect(loud);
    return { filter: filter.frequency, gain: loud.gain, out: loud };
  };
  layer({ type: 'lowpass', frequency: 170, Q: 0.3 }, 0.48).out.connect(shell);
  layer({ type: 'bandpass', frequency: 420, Q: 0.4 }, 0.06).out.connect(shell);
  // Two waves take turns, so that one can still draw back while the next comes in.
  const waves = [0, 1].map(() => {
    const body = layer({ type: 'lowpass', frequency: 260, Q: 0.2 }, 0.03);
    const foam = layer({ type: 'highpass', frequency: 3400, Q: 0.2 }, 0.001);
    const place = new StereoPannerNode(context, { pan: 0 });
    body.out.connect(place);
    foam.out.connect(place);
    place.connect(shell);
    return { body, foam, pan: place.pan };
  });
  let turn = 0;
  let next = 0;
  const roll = () => {
    const { body, foam, pan } = waves[turn++ % 2]!;
    const size = chance(0.55, 1);
    const rises = chance(2.1, 3.4);
    const from = context.currentTime + 0.05;
    const breaks = from + rises;
    // It swells, a little faster at the end,
    body.gain.setTargetAtTime(0.24 * size, from, rises / 2.2);
    body.filter.setTargetAtTime(520 + 500 * size, from, rises / 2);
    pan.setTargetAtTime(chance(-0.5, 0.5), from, 1.4);
    // breaks,
    body.gain.setTargetAtTime(0.42 * size, breaks, 0.16);
    body.filter.setTargetAtTime(1500 + 1500 * size, breaks, 0.2);
    foam.gain.setTargetAtTime(0.05 * size, breaks + 0.1, 0.3);
    // and runs out over the sand.
    body.gain.setTargetAtTime(0.03, breaks + 0.7, 1.1);
    body.filter.setTargetAtTime(260, breaks + 0.7, 1.3);
    foam.gain.setTargetAtTime(0.001, breaks + 1.1, 1.25);
    next = window.setTimeout(roll, (rises + chance(2.4, 4.6)) * 1000);
  };
  const loudness = (soft: boolean) => (soft ? 0.24 : 0.85);
  level.gain.setTargetAtTime(loudness(softly), now, 0.7);
  water.start();
  roll();
  return {
    soften: (soft) => level.gain.setTargetAtTime(loudness(soft), context.currentTime, 0.5),
    close() {
      clearTimeout(next);
      const end = context.currentTime;
      level.gain.cancelScheduledValues(end);
      level.gain.setTargetAtTime(0, end, 0.3);
      water.stop(end + 2);
      water.onended = () => level.disconnect();
    },
  };
}
