// One metre between points, 1/20 second between steps. Even at 25 m
// depth the Courant number sqrt(g*d)*dt/dx stays below one.
export const waveSpeed = (depth: number) => Math.sqrt(9.81 * depth);
export class Water {
  height = new Float64Array(181);
  velocity = new Float64Array(this.height.length);
  time = 0;
  drop(x: number) {
    for (let i = 1; i < this.height.length - 1; i++)
      this.height[i] += 1.7 * Math.exp(-(((i - x * 180) / 4) ** 2));
  }
  step(depth: number, amplitude: number) {
    const dt = 0.05;
    const h = this.height;
    this.time += dt;
    h[0] = amplitude * Math.sin(this.time * 1.35);
    // Central difference for curvature, with light damping toward the far shore.
    for (let i = 1; i < h.length - 1; i++) {
      const curvature = h[i - 1] - 2 * h[i] + h[i + 1];
      this.velocity[i] =
        (this.velocity[i] + dt * 9.81 * depth * curvature) *
        (0.998 - 0.08 * Math.max(0, (i - 155) / 25) ** 2);
    }
    for (let i = 1; i < h.length - 1; i++) h[i] += dt * this.velocity[i];
  }
}
export const particleCount = 2048;
export const batches = (warps: number) => Math.ceil(particleCount / (32 * warps));

export type Point = { x: number; y: number };
export type Drawing = Point[][];
export type Sample = { drawing: Drawing; cross: boolean };
export function example(cross: boolean, stretch = 1): Drawing {
  if (cross)
    return [
      [
        { x: 44, y: 44 },
        { x: 196, y: 196 },
      ],
      [
        { x: 44, y: 196 },
        { x: 196, y: 44 },
      ],
    ];
  return [
    Array.from({ length: 65 }, (_, i) => ({
      x: 120 + 78 * Math.cos((i * Math.PI) / 32) * stretch,
      y: 120 + 78 * Math.sin((i * Math.PI) / 32),
    })),
  ];
}

// Normalise the bounding box and rasterise strokes on a 12 × 12 grid.
// Interpolation keeps the input independent of pointer sampling speed.
export function pixels(drawing: Drawing) {
  const input = new Float64Array(144);
  const points = drawing.flat();
  if (!points.length) return input;
  let left = Infinity,
    right = -Infinity,
    top = Infinity,
    bottom = -Infinity;
  for (const { x, y } of points) {
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  const scale = 9 / Math.max(1, right - left, bottom - top);
  for (const stroke of drawing) {
    stroke.forEach((point, index) => {
      const previous = stroke[index - 1] ?? point;
      const dx = point.x - previous.x,
        dy = point.y - previous.y;
      const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) * scale * 4));
      for (let k = 0; k <= steps; k++) {
        const x = 5.5 + (previous.x + (k * dx) / steps - (left + right) / 2) * scale;
        const y = 5.5 + (previous.y + (k * dy) / steps - (top + bottom) / 2) * scale;
        for (let row = Math.floor(y); row <= Math.ceil(y); row++)
          for (let col = Math.floor(x); col <= Math.ceil(x); col++) {
            const pos = row * 12 + col;
            input[pos] = Math.max(input[pos], 1 - Math.hypot(x - col, y - row));
          }
      }
    });
  }
  return input;
}

// One hidden layer, sigmoid output and binary cross-entropy. A repeatable
// initialisation lets readers change only the examples between runs.
export function train(samples: Sample[]) {
  let seed = 27;
  const weight = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 0.32;
  const hidden = Array.from({ length: 8 }, () => ({
    weights: Float64Array.from({ length: 144 }, weight),
    bias: 0,
    out: weight(),
  }));
  let bias = 0;
  function forward(input: Float64Array) {
    const values = hidden.map((h) =>
      Math.tanh(h.weights.reduce((s, w, i) => s + w * input[i], h.bias)),
    );
    const sum = values.reduce((s, v, i) => s + v * hidden[i].out, bias);
    return { values, probability: 1 / (1 + Math.exp(-sum)) };
  }
  const data = samples.map((s) => ({ input: pixels(s.drawing), target: Number(s.cross) }));
  for (let epoch = 0; epoch < 60; epoch++) {
    for (const { input, target } of data) {
      const { values, probability } = forward(input);
      const error = 0.09 * (target - probability);
      hidden.forEach((h, j) => {
        const delta = error * h.out * (1 - values[j] ** 2);
        for (let i = 0; i < input.length; i++) h.weights[i] += delta * input[i];
        h.bias += delta;
        h.out += error * values[j];
      });
      bias += error;
    }
  }
  return (drawing: Drawing) => forward(pixels(drawing)).probability;
}
