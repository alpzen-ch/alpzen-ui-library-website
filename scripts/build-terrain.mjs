// Creates src/assets/pilatus.bin from the 2 m tiles of swissALTI3D, © swisstopo (open data).
// Usage: node scripts/build-terrain.mjs <folder with files such as 2661-1203.tif>
// Tiles: https://data.geo.admin.ch/api/stac/v1/collections/ch.swisstopo.swissalti3d
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const [folder] = process.argv.slice(2);
// Kilometers in the Swiss grid (LV95): west, north, number of tiles.
const [west, north, columns, rows] = [2655, 1207, 13, 10];
const perTile = 20; // One height every 50 m.
const block = 500 / perTile;
const width = columns * perTile;
const heights = new Uint16Array(width * rows * perTile);

for (let row = 0; row < rows; row++) {
  for (let column = 0; column < columns; column++) {
    const file = join(folder, `${west + column}-${north - row}.tif`);
    const { data, info } = await sharp(file)
      .raw({ depth: 'float' })
      .toBuffer({ resolveWithObject: true });
    const pixels = new Float32Array(data.buffer, data.byteOffset, data.length / 4);
    for (let y = 0; y < perTile; y++) {
      for (let x = 0; x < perTile; x++) {
        let [sum, count] = [0, 0];
        for (let v = 0; v < block; v++) {
          for (let u = 0; u < block; u++) {
            const height = pixels[((y * block + v) * 500 + x * block + u) * info.channels];
            if (height > 0) {
              sum += height;
              count++;
            }
          }
        }
        // Tenths of a meter.
        heights[(row * perTile + y) * width + column * perTile + x] = (sum / count) * 10;
      }
    }
  }
}
writeFileSync('src/assets/pilatus.bin', heights);
let highest = 0;
heights.forEach((height, i) => (highest = height > heights[highest] ? i : highest));
console.log(
  `${width} × ${heights.length / width}, highest ${heights[highest] / 10} m at`,
  `${west + ((highest % width) + 0.5) / perTile} / ${north + 1 - (Math.floor(highest / width) + 0.5) / perTile}`,
);
