// What surrounds the mountain: sun, moon and stars, the lights of the villages, and the fog that
// lies over the lakes in autumn.
import { Geometry, Mesh, Program, Triangle } from 'ogl';
import type { createTerrain } from './terrain';
import { exaggeration, lake, toScene } from './terrain';

type Terrain = Awaited<ReturnType<typeof createTerrain>>;

const fogHeight = 960;

const sky = /* glsl */ `#version 300 es
precision highp float;
in vec2 vUv;
uniform vec3 uBackground;
uniform float uNight;
uniform vec2 uSize;
uniform float uScroll;
out vec4 color;

float random(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

void main() {
  vec2 place = vec2(vUv.x * uSize.x / uSize.y, vUv.y);
  float edge = uSize.x / uSize.y;
  vec3 result = uBackground;

  vec2 field = place * 26.0;
  vec2 box = floor(field);
  vec2 star = vec2(random(box), random(box + 7.0)) * 0.8 + 0.1;
  float size = 0.03 + 0.05 * random(box + 3.0);
  float shine = (1.0 - smoothstep(size * 0.4, size, distance(fract(field), star))) * step(0.62, random(box + 11.0));
  result = mix(result, vec3(0.86, 0.91, 1.0), shine * smoothstep(0.45, 0.75, vUv.y) * uNight * (0.35 + 0.6 * random(box + 5.0)));

  // The sun sets behind the mountain while the moon rises, and the other way around.
  float top = 0.83 + uScroll * 0.5;
  vec2 sun = vec2(edge * 0.8, mix(top, 0.1, uNight));
  float toSun = distance(place, sun);
  float day = 1.0 - smoothstep(0.5, 0.9, uNight);
  result = mix(result, vec3(1.0, 0.82, 0.42), exp(-toSun * 9.0) * 0.5 * day);
  result = mix(result, vec3(1.0, 0.77, 0.3), (1.0 - smoothstep(0.052, 0.055, toSun)) * day);

  vec2 moon = vec2(edge * 0.8, mix(0.1, top, uNight));
  float toMoon = distance(place, moon);
  float crescent = (1.0 - smoothstep(0.047, 0.05, toMoon)) * smoothstep(0.045, 0.048, distance(place, moon + vec2(-0.022, 0.014)));
  float night = smoothstep(0.1, 0.5, uNight);
  result = mix(result, vec3(0.7, 0.8, 1.0), exp(-toMoon * 10.0) * 0.14 * night);
  result = mix(result, vec3(0.95, 0.96, 0.92), crescent * night);
  color = vec4(result, 1.0);
}`;

const lightVertex = /* glsl */ `#version 300 es
in vec3 position;
in float order;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
uniform float uNight;
uniform float uPixels;
out float vOn;
void main() {
  // They go on one after the other.
  vOn = smoothstep(0.35 + order * 0.5, 0.45 + order * 0.5, uNight);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = uPixels * (5.0 + 4.0 * fract(order * 17.0));
}`;
const lightFragment = /* glsl */ `#version 300 es
precision highp float;
in float vOn;
out vec4 color;
void main() {
  float away = length(gl_PointCoord - 0.5) * 2.0;
  color = vec4(1.0, 0.82, 0.5, (1.0 - smoothstep(0.15, 1.0, away)) * vOn);
}`;

const fogVertex = /* glsl */ `#version 300 es
in vec3 position;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
out float vGround;
out vec2 vPlace;
void main() {
  vGround = position.y;
  vPlace = position.xz;
  float y = ${((fogHeight - lake) * 0.001 * exaggeration).toFixed(4)};
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x, y, position.z, 1.0);
}`;
const fogFragment = /* glsl */ `#version 300 es
precision highp float;
in float vGround;
in vec2 vPlace;
uniform vec3 uBackground;
uniform vec3 uLine;
uniform float uNight;
uniform float uFog;
uniform float uTime;
uniform vec3 uHole;
out vec4 color;

float random(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(random(i), random(i + vec2(1.0, 0.0)), f.x),
    mix(random(i + vec2(0.0, 1.0)), random(i + vec2(1.0, 1.0)), f.x), f.y);
}
float cloud(vec2 p) { return noise(p) * 0.55 + noise(p * 2.1 + 4.0) * 0.3 + noise(p * 4.3 + 9.0) * 0.15; }

void main() {
  vec2 drift = vec2(uTime * 0.05, uTime * 0.02);
  float shape = cloud(vPlace * 0.9 + drift);
  float billow = cloud(vPlace * 1.7 - drift * 1.4 + shape);
  // Thin where it touches the mountain.
  float amount = smoothstep(0.0, 210.0, ${fogHeight.toFixed(1)} - vGround + (shape - 0.5) * 320.0);
  vec2 border = vec2(6.5, 5.0) - abs(vPlace);
  amount *= smoothstep(0.2, 2.4, border.x) * smoothstep(0.2, 2.4, border.y);
  amount *= smoothstep(uHole.z * 0.35, uHole.z, distance(vPlace, uHole.xy) + (billow - 0.5) * uHole.z * 0.7 + 0.001);
  vec3 lit = mix(vec3(1.0), mix(uBackground, vec3(0.72, 0.8, 0.95), 0.34), uNight);
  vec3 shade = mix(mix(vec3(1.0), uLine, 0.34), mix(uBackground, uLine, 0.12), uNight);
  color = vec4(mix(shade, lit, smoothstep(0.32, 0.62, billow)), amount * uFog * 0.94);
}`;

/** Villages by the lakes and the hotel at the top, in kilometers from the middle of the map. */
const places = [
  { x: 2.3, z: 2.25, spread: 0.3, lights: 26 }, // Alpnachstad
  { x: 1.95, z: 3.7, spread: 0.5, lights: 46 }, // Alpnach Dorf
  { x: 4.7, z: -1.1, spread: 0.55, lights: 60 }, // Hergiswil
  { x: 0.72, z: -0.38, spread: 0.05, lights: 4 }, // Pilatus Kulm
];

export const addWeather = ({ gl, scene, geometry, heightAt, uniforms }: Terrain) => {
  const weather = {
    uBackground: uniforms.uBackground,
    uLine: uniforms.uLine,
    uNight: { value: 0 },
    uSize: { value: [1, 1] },
    uScroll: { value: 0 },
    uPixels: { value: 1 },
    uFog: { value: 0 },
    uTime: { value: 0 },
    uHole: { value: [0, 0, 0] },
  };

  const background = new Mesh(gl, {
    geometry: new Triangle(gl),
    program: new Program(gl, {
      vertex: `#version 300 es
in vec2 uv;
in vec2 position;
out vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position, 0.0, 1.0); }`,
      fragment: sky,
      uniforms: weather,
      depthTest: false,
      depthWrite: false,
    }),
    frustumCulled: false,
    renderOrder: -1,
  });
  background.setParent(scene);

  // The same villages on every visit.
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const position: number[] = [];
  const order: number[] = [];
  for (const { x, z, spread, lights } of places) {
    for (let i = 0, tries = 0; i < lights && tries < 2000; tries++) {
      const angle = random() * Math.PI * 2;
      const away = spread * Math.sqrt(random()) * (0.4 + random());
      const [px, pz] = [x + Math.cos(angle) * away, z + Math.sin(angle) * away];
      const height = heightAt(px, pz);
      if (height === undefined || height < lake + 3 || (height > 620 && height < 1900)) continue;
      position.push(...toScene(px, height, pz, 14));
      order.push(random());
      i++;
    }
  }
  new Mesh(gl, {
    mode: gl.POINTS,
    geometry: new Geometry(gl, {
      position: { size: 3, data: new Float32Array(position) },
      order: { size: 1, data: new Float32Array(order) },
    }),
    program: new Program(gl, {
      vertex: lightVertex,
      fragment: lightFragment,
      uniforms: weather,
      transparent: true,
      depthWrite: false,
    }),
    frustumCulled: false,
    renderOrder: 2,
  }).setParent(scene);

  new Mesh(gl, {
    geometry,
    program: new Program(gl, {
      vertex: fogVertex,
      fragment: fogFragment,
      uniforms: weather,
      transparent: true,
      depthWrite: false,
      cullFace: false,
    }),
    frustumCulled: false,
    renderOrder: 1,
  }).setParent(scene);

  return weather;
};

/** Height of the fog in the scene. */
export const fogLevel = (fogHeight - lake) * 0.001 * exaggeration;
