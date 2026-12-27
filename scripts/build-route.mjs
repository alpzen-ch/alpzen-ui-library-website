// Creates src/assets/route.json: a walkable way from Alpnachstad to the highest point of Pilatus.
// It is calculated from src/assets/pilatus.bin and avoids steep ground. It is not an official trail.
import { readFileSync, writeFileSync } from 'node:fs';

const [columns, rows, cell] = [260, 200, 0.05];
const file = readFileSync('src/assets/pilatus.bin');
const heights = new Uint16Array(file.buffer, file.byteOffset, columns * rows);
const at = (x, z) => heights[z * columns + x] / 10;

// The shore closest to Alpnachstad, in kilometers of the Swiss grid (LV95).
const village = [(2663.75 - 2655) / cell, (1208 - 1200.8) / cell];
let start = -1;
let nearest = Infinity;
heights.forEach((height, i) => {
  const distance = Math.hypot((i % columns) - village[0], Math.floor(i / columns) - village[1]);
  if (height > 4350 && height < 4450 && distance < nearest) [start, nearest] = [i, distance];
});
const end = heights.reduce((best, height, i) => (height > heights[best] ? i : best), 0);

const cost = new Float64Array(heights.length).fill(Infinity);
const before = new Int32Array(heights.length).fill(-1);
const steps = [];
for (let z = -2; z <= 2; z++) {
  for (let x = -2; x <= 2; x++) if (Math.max(Math.abs(x), Math.abs(z)) > 0) steps.push([x, z]);
}
const open = new Set([start]);
cost[start] = 0;
while (open.size > 0) {
  let current = -1;
  for (const i of open) if (current < 0 || cost[i] < cost[current]) current = i;
  open.delete(current);
  if (current === end) break;
  const [x, z] = [current % columns, Math.floor(current / columns)];
  for (const [dx, dz] of steps) {
    const [nx, nz] = [x + dx, z + dz];
    if (nx < 0 || nz < 0 || nx >= columns || nz >= rows || at(nx, nz) < 435) continue;
    const length = Math.hypot(dx, dz) * cell * 1000;
    const slope = Math.abs(at(nx, nz) - at(x, z)) / length;
    const next = cost[current] + length * (1 + (slope / 0.28) ** 3);
    const i = nz * columns + nx;
    if (next < cost[i]) {
      cost[i] = next;
      before[i] = current;
      open.add(i);
    }
  }
}

let points = [];
for (let i = end; i >= 0; i = before[i]) {
  points.unshift([
    ((i % columns) - (columns - 1) / 2) * cell,
    (Math.floor(i / columns) - (rows - 1) / 2) * cell,
  ]);
}
// Rounds the corners of the grid.
for (let round = 0; round < 3; round++) {
  points = points.map((point, i) =>
    i === 0 || i === points.length - 1
      ? point
      : point.map((value, k) => (points[i - 1][k] + 2 * value + points[i + 1][k]) / 4),
  );
}
// Even distances, so that scrolling has an even speed.
const lengths = [0];
for (let i = 1; i < points.length; i++) {
  lengths.push(
    lengths[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]),
  );
}
const total = lengths.at(-1);
const count = 181;
const route = Array.from({ length: count }, (_, i) => {
  const wanted = (i / (count - 1)) * total;
  const k = Math.max(
    1,
    lengths.findIndex((length) => length >= wanted - 1e-9),
  );
  const share = (wanted - lengths[k - 1]) / (lengths[k] - lengths[k - 1]);
  const [x, z] = [0, 1].map((n) => points[k - 1][n] + (points[k][n] - points[k - 1][n]) * share);
  const [column, row] = [x / cell + (columns - 1) / 2, z / cell + (rows - 1) / 2];
  const [c, r] = [Math.floor(column), Math.floor(row)];
  const [u, v] = [column - c, row - r];
  const height =
    (at(c, r) * (1 - u) + at(c + 1, r) * u) * (1 - v) +
    (at(c, r + 1) * (1 - u) + at(c + 1, r + 1) * u) * v;
  return [Number(x.toFixed(3)), Math.round(height), Number(z.toFixed(3))];
});
// The map has the average of 50 m, which cuts off the very top.
route.at(-1)[1] = 2128;
writeFileSync('src/assets/route.json', `${JSON.stringify(route)}\n`);
console.log(`${total.toFixed(1)} km, ${route[0][1]} m to ${route.at(-1)[1]} m`);
console.log([0, 0.25, 0.5, 0.75, 1].map((t) => route[Math.round(t * (count - 1))][1]).join(' '));
