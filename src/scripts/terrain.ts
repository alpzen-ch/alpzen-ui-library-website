// The real terrain of Pilatus as contour lines. It takes its colors from the theme and its spacing
// from the density. Used by the map behind the headline and by the hike.
import { Camera, Geometry, Mesh, Program, Renderer, Transform } from 'ogl';
import heightsUrl from '../assets/pilatus.bin?url';

// One height every 50 m, in tenths of a meter. One unit of the scene is one kilometer.
const [columns, rows, cell] = [260, 200, 0.05];
export const exaggeration = 1.7;
export const lake = 434;
export const summit = 2128;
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

let loading: Promise<Float32Array> | undefined;
/** Heights in meters, loaded once for the whole page. */
const loadHeights = () =>
  (loading ??= fetch(heightsUrl).then(async (response) => {
    if (!response.ok) throw new Error(`The terrain could not be loaded: ${response.status}`);
    return Float32Array.from(new Uint16Array(await response.arrayBuffer()), (h) => h / 10);
  }));

/** Position in the scene, `lift` meters above the ground. */
export const toScene = (x: number, height: number, z: number, lift = 0) =>
  [x, (height + lift - lake) * 0.001 * exaggeration, z] as [number, number, number];

export const createTerrain = async (root: HTMLElement) => {
  const canvas = root.querySelector('canvas')!;
  const heights = await loadHeights();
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
    uRise: { value: 1 },
    uReveal: { value: summit + 100 },
    uSpacingFrom: { value: getSpacing() },
    uSpacingTo: { value: getSpacing() },
    uSpacingMix: { value: 1 },
    uMarked: { value: lake },
    uMarkedStrength: { value: 0 },
  };
  const scene = new Transform();
  const geometry = createGeometry(gl, heights);
  const ground = new Mesh(gl, {
    geometry,
    program: new Program(gl, { vertex, fragment, uniforms, cullFace: false }),
    // The shader turns meters into kilometers, which the check for visibility does not know.
    frustumCulled: false,
  });
  ground.setParent(scene);
  const camera = new Camera(gl, { fov: 27, near: 1, far: 60 });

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

  const readColors = createColorReader();
  const updateTheme = () => {
    const [r, g, b] = readColors('colorNeutralBackground2') as [number, number, number];
    uniforms.uBackground.value = [r, g, b];
    gl.clearColor(r, g, b, 1);
    uniforms.uLine.value = readColors('colorBrandStroke1');
    uniforms.uWater.value = readColors('colorBrandBackgroundSubtle');
    uniforms.uAccent.value = readColors('colorBrandForeground1');
  };

  return {
    canvas,
    renderer,
    gl,
    scene,
    geometry,
    camera,
    uniforms,
    heightAt,
    /** Calls back now, and whenever the theme or the size changes or the page scrolls. */
    watch: (on: { theme: () => void; scroll: () => void; visible: (value: boolean) => void }) => {
      const theme = () => {
        updateTheme();
        on.theme();
      };
      const size = () => {
        renderer.setSize(canvas.clientWidth, canvas.clientHeight);
        // The size belongs to the style sheet.
        canvas.style.removeProperty('width');
        canvas.style.removeProperty('height');
        camera.perspective({ aspect: gl.canvas.width / Math.max(1, gl.canvas.height) });
        on.scroll();
      };
      theme();
      size();
      new ResizeObserver(size).observe(canvas);
      new MutationObserver(theme).observe(document.documentElement, {
        attributeFilter: ['data-scheme', 'data-brand', 'data-density'],
      });
      matchMedia('(prefers-color-scheme: dark)').addEventListener('change', theme);
      addEventListener('scroll', on.scroll, { passive: true });
      new IntersectionObserver(([entry]) => on.visible(entry!.isIntersecting)).observe(canvas);
      canvas.addEventListener('webglcontextlost', () => root.removeAttribute('data-ready'));
      root.dataset.ready = '';
    },
  };
};

/** Values that move towards their target. Returns false when all of them have arrived. */
export const createMotion = <Name extends string>(
  start: Record<Name, number>,
  speed: Record<Name, number>,
) => {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const current = { ...start };
  const target = { ...start };
  return {
    current,
    target,
    still,
    step: (seconds: number) => {
      let moving = false;
      for (const name of Object.keys(current) as Name[]) {
        const rest = target[name] - current[name];
        if (still.matches || Math.abs(rest) < 0.0005) current[name] = target[name];
        else {
          current[name] += rest * (1 - Math.exp(-seconds * speed[name]));
          moving = true;
        }
      }
      return moving;
    },
  };
};

export const isDark = () => getComputedStyle(document.documentElement).colorScheme === 'dark';
export { getSpacing };
