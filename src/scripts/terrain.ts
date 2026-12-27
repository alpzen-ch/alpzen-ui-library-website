// The map behind the headline: the real terrain of Pilatus as contour lines. It takes its colors
// from the theme and its spacing from the density, and only draws when something changes.
import { Camera, Geometry, Mesh, Program, Renderer, Transform, Vec3 } from 'ogl';
import heightsUrl from '../assets/pilatus.bin?url';

// One height every 50 m, in tenths of a meter. One unit of the scene is one kilometer.
const [columns, rows, cell] = [260, 200, 0.05];
const exaggeration = 1.7;
const lake = 434;
const summit = 2128;
const lineSpacing = { compact: 50, comfortable: 100, spacious: 200 };

const vertex = /* glsl */ `#version 300 es
in vec3 position;
in vec3 normal;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
uniform float uRise;
out float vHeight;
out vec3 vNormal;
out vec2 vPlace;
void main() {
  vHeight = position.y;
  vNormal = normal;
  vPlace = position.xz;
  float y = (position.y - ${lake.toFixed(1)}) * 0.001 * ${exaggeration} * uRise;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x, y, position.z, 1.0);
}`;

const fragment = /* glsl */ `#version 300 es
precision highp float;
in float vHeight;
in vec3 vNormal;
in vec2 vPlace;
uniform vec3 uBackground;
uniform vec3 uLine;
uniform vec3 uWater;
uniform vec3 uAccent;
uniform float uSpacingFrom;
uniform float uSpacingTo;
uniform float uSpacingMix;
uniform float uReveal;
uniform float uMarked;
uniform float uMarkedStrength;
out vec4 color;

float contour(float spacing, float width) {
  float value = vHeight / spacing;
  float perPixel = max(fwidth(value), 1e-5);
  float distanceToLine = abs(fract(value - 0.5) - 0.5) / perPixel;
  // Where lines would touch, they fade into an even tone.
  return (1.0 - smoothstep(width - 0.5, width + 0.5, distanceToLine)) * (1.0 - smoothstep(0.2, 0.6, perPixel));
}

void main() {
  vec2 half_ = vec2(${((columns * cell) / 2).toFixed(2)}, ${((rows * cell) / 2).toFixed(2)});
  vec2 border = half_ - abs(vPlace);
  float inside = smoothstep(0.0, 2.2, border.x) * smoothstep(0.0, 2.2, border.y);

  float light = dot(normalize(vNormal), normalize(vec3(-0.5, 0.75, -0.45)));
  vec3 result = mix(uBackground, uLine, 0.16 * (1.0 - clamp(light, 0.0, 1.0)));
  result = mix(uWater, result, smoothstep(${(lake + 1).toFixed(1)}, ${(lake + 6).toFixed(1)}, vHeight));

  float shown = 1.0 - smoothstep(uReveal - 60.0, uReveal, vHeight);
  float minor = mix(contour(uSpacingFrom, 0.6), contour(uSpacingTo, 0.6), uSpacingMix);
  float major = contour(500.0, 1.1);
  result = mix(result, uLine, max(minor * 0.42, major * 0.85) * shown);

  float marked = 1.0 - smoothstep(1.0, 2.0, abs(vHeight - uMarked) / max(fwidth(vHeight), 1e-3));
  result = mix(result, uAccent, marked * uMarkedStrength);

  color = vec4(mix(uBackground, result, inside), 1.0);
}`;

const createGeometry = (gl: Renderer['gl'], heights: Float32Array) => {
  const position = new Float32Array(heights.length * 3);
  const normal = new Float32Array(heights.length * 3);
  const at = (x: number, z: number) =>
    heights[Math.min(rows - 1, Math.max(0, z)) * columns + Math.min(columns - 1, Math.max(0, x))]!;
  for (let z = 0; z < rows; z++) {
    for (let x = 0; x < columns; x++) {
      const i = (z * columns + x) * 3;
      position.set([(x - (columns - 1) / 2) * cell, at(x, z), (z - (rows - 1) / 2) * cell], i);
      const slopeX = (at(x - 1, z) - at(x + 1, z)) / 100;
      const slopeZ = (at(x, z - 1) - at(x, z + 1)) / 100;
      const length = Math.hypot(slopeX, 1, slopeZ);
      normal.set([slopeX / length, 1 / length, slopeZ / length], i);
    }
  }
  const index = new Uint16Array((columns - 1) * (rows - 1) * 6);
  let next = 0;
  for (let z = 0; z < rows - 1; z++) {
    for (let x = 0; x < columns - 1; x++) {
      const a = z * columns + x;
      const c = a + columns;
      index.set([a, c, a + 1, a + 1, c, c + 1], next);
      next += 6;
    }
  }
  return new Geometry(gl, {
    position: { size: 3, data: position },
    normal: { size: 3, data: normal },
    index: { data: index },
  });
};

/** Reads design tokens as numbers, whatever notation the theme uses. */
const createColorReader = () => {
  const context = new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true })!;
  return (token: string) => {
    context.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(
      `--site-${token}`,
    );
    context.fillRect(0, 0, 1, 1);
    const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
    return [r! / 255, g! / 255, b! / 255];
  };
};

const getSpacing = () =>
  lineSpacing[
    (document.documentElement.dataset.density ?? 'comfortable') as keyof typeof lineSpacing
  ] ?? lineSpacing.comfortable;

export const startTerrain = async (root: HTMLElement) => {
  const canvas = root.querySelector('canvas')!;
  const label = root.querySelector<HTMLElement>('[data-height]')!;
  const area = root.parentElement!;
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  const response = await fetch(heightsUrl);
  if (!response.ok) throw new Error(`The terrain could not be loaded: ${response.status}`);
  const heights = Float32Array.from(new Uint16Array(await response.arrayBuffer()), (h) => h / 10);

  const renderer = new Renderer({
    canvas,
    dpr: Math.min(devicePixelRatio, 2),
    antialias: true,
    webgl: 2,
    powerPreference: 'low-power',
  });
  const { gl } = renderer;
  if (!renderer.isWebgl2) throw new Error('WebGL 2 is not available');

  const uniforms = {
    uBackground: { value: [1, 1, 1] },
    uLine: { value: [0, 0, 0] },
    uWater: { value: [1, 1, 1] },
    uAccent: { value: [0, 0, 0] },
    uRise: { value: 0 },
    uReveal: { value: lake },
    uSpacingFrom: { value: getSpacing() },
    uSpacingTo: { value: getSpacing() },
    uSpacingMix: { value: 1 },
    uMarked: { value: lake },
    uMarkedStrength: { value: 0 },
  };
  const scene = new Transform();
  new Mesh(gl, {
    geometry: createGeometry(gl, heights),
    program: new Program(gl, { vertex, fragment, uniforms, cullFace: false }),
    // The shader turns meters into kilometers, which the check for visibility does not know.
    frustumCulled: false,
  }).setParent(scene);
  const camera = new Camera(gl, { fov: 27, near: 1, far: 60 });

  // Values that move towards their target.
  const current = { rise: 0, spacing: 1, marked: 0, turn: 0, tilt: 0, scroll: 0 };
  const target = { rise: 1, spacing: 1, marked: 0, turn: 0, tilt: 0, scroll: 0 };
  const speed = { rise: 1.6, spacing: 5, marked: 9, turn: 3, tilt: 3, scroll: 8 };

  let frame = 0;
  let before = 0;
  let visible = true;
  const pointer = { x: 0, y: 0, inside: false };

  const heightAt = (x: number, z: number) => {
    const column = x / cell + (columns - 1) / 2;
    const row = z / cell + (rows - 1) / 2;
    if (column < 0 || row < 0 || column >= columns - 1 || row >= rows - 1) return undefined;
    const i = Math.floor(row) * columns + Math.floor(column);
    const [u, v] = [column % 1, row % 1];
    return (
      (heights[i]! * (1 - u) + heights[i + 1]! * u) * (1 - v) +
      (heights[i + columns]! * (1 - u) + heights[i + columns + 1]! * u) * v
    );
  };

  const numbers = new Intl.NumberFormat(document.documentElement.lang === 'de' ? 'de-CH' : 'en');

  /** Marks the height under the pointer all around the mountain. */
  const mark = () => {
    const box = canvas.getBoundingClientRect();
    const x = ((pointer.x - box.left) / box.width) * 2 - 1;
    const y = 1 - ((pointer.y - box.top) / box.height) * 2;
    let found: number | undefined;
    if (pointer.inside && Math.abs(x) < 1 && Math.abs(y) < 1) {
      const from = camera.position;
      const ray = new Vec3(x, y, 0.5);
      camera.unproject(ray);
      ray.sub(from).normalize();
      for (let distance = 6; distance < 34; distance += 0.04) {
        const height = heightAt(from.x + ray.x * distance, from.z + ray.z * distance);
        if (height === undefined) continue;
        const ground = (height - lake) * 0.001 * exaggeration * current.rise;
        if (from.y + ray.y * distance <= ground) {
          found = height;
          break;
        }
      }
    }
    if (found === undefined || found < lake + 5) {
      target.marked = 0;
      label.hidden = true;
      return;
    }
    target.marked = 1;
    uniforms.uMarked.value = found;
    label.hidden = false;
    label.textContent = `${numbers.format(Math.round(found))} m`;
    label.style.translate = `${pointer.x - box.left + 14}px ${pointer.y - box.top - 34}px`;
  };

  const draw = (now: number) => {
    const seconds = Math.min(0.05, (now - before) / 1000);
    before = now;
    let moving = false;
    for (const name of Object.keys(current) as (keyof typeof current)[]) {
      const rest = target[name] - current[name];
      if (still.matches || Math.abs(rest) < 0.0005) current[name] = target[name];
      else {
        current[name] += rest * (1 - Math.exp(-seconds * speed[name]));
        moving = true;
      }
    }
    uniforms.uRise.value = current.rise;
    uniforms.uReveal.value = lake + (summit + 100 - lake) * current.rise;
    uniforms.uSpacingMix.value = current.spacing;
    uniforms.uMarkedStrength.value = current.marked;

    // Seen from the north-east, where Lucerne is. Scrolling leads to the view from above.
    const angle = 0.52 + current.turn * 0.1;
    const pitch = 0.3 + current.tilt * 0.05 + current.scroll * 0.8;
    const away = canvas.clientWidth < 600 ? 19 : 17;
    camera.position.set(
      Math.sin(angle) * Math.cos(pitch) * away,
      Math.sin(pitch) * away,
      -Math.cos(angle) * Math.cos(pitch) * away,
    );
    camera.lookAt([0, 0.7, 0]);
    if (pointer.inside) mark();
    renderer.render({ scene, camera });
    frame = moving && visible ? requestAnimationFrame(draw) : 0;
  };
  const redraw = () => {
    if (frame || !visible) return;
    before = performance.now();
    frame = requestAnimationFrame(draw);
  };

  const readColors = createColorReader();
  const updateTheme = () => {
    const [r, g, b] = readColors('colorNeutralBackground2') as [number, number, number];
    uniforms.uBackground.value = [r, g, b];
    gl.clearColor(r, g, b, 1);
    uniforms.uLine.value = readColors('colorBrandStroke1');
    uniforms.uWater.value = readColors('colorBrandBackgroundSubtle');
    uniforms.uAccent.value = readColors('colorBrandForeground1');
    const spacing = getSpacing();
    if (spacing !== uniforms.uSpacingTo.value) {
      uniforms.uSpacingFrom.value = uniforms.uSpacingTo.value;
      uniforms.uSpacingTo.value = spacing;
      current.spacing = 0;
    }
    redraw();
  };
  const updateSize = () => {
    renderer.setSize(root.clientWidth, root.clientHeight);
    // The size belongs to the style sheet.
    canvas.style.removeProperty('width');
    canvas.style.removeProperty('height');
    camera.perspective({ aspect: root.clientWidth / Math.max(1, root.clientHeight) });
    redraw();
  };
  const updateScroll = () => {
    target.scroll = still.matches ? 0 : Math.min(1, scrollY / Math.max(1, area.offsetHeight));
    redraw();
  };

  updateTheme();
  updateSize();
  updateScroll();
  new ResizeObserver(updateSize).observe(root);
  new MutationObserver(updateTheme).observe(document.documentElement, {
    attributeFilter: ['data-scheme', 'data-brand', 'data-density'],
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', updateTheme);
  addEventListener('scroll', updateScroll, { passive: true });
  new IntersectionObserver(([entry]) => {
    visible = entry!.isIntersecting;
    redraw();
  }).observe(root);

  area.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return;
    Object.assign(pointer, { x: event.clientX, y: event.clientY, inside: true });
    if (!still.matches) {
      target.turn = (event.clientX / innerWidth) * 2 - 1;
      target.tilt = (event.clientY / innerHeight) * 2 - 1;
    }
    redraw();
  });
  area.addEventListener('pointerleave', () => {
    pointer.inside = false;
    label.hidden = true;
    Object.assign(target, { marked: 0, turn: 0, tilt: 0 });
    redraw();
  });
  canvas.addEventListener('webglcontextlost', () => root.removeAttribute('data-ready'));
  root.dataset.ready = '';
};
