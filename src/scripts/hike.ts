// The way up Pilatus. The camera follows it while the stages scroll past.
import { Geometry, Mesh, Polyline, Program, Vec3 } from 'ogl';
import route from '../assets/route.json';
import { createMotion, createTerrain, getSpacing, toScene } from './terrain';

const pathFragment = /* glsl */ `
precision highp float;
uniform vec3 uAccent;
uniform vec3 uLine;
uniform float uDone;
varying vec2 vUv;
void main() {
  bool done = vUv.y <= uDone;
  // What lies ahead is dotted.
  if (!done && fract(vUv.y * 60.0) > 0.5) discard;
  gl_FragColor = vec4(done ? uAccent : uLine, 1.0);
}`;

const markVertex = /* glsl */ `#version 300 es
in vec3 position;
in float part;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
uniform vec3 uHead;
uniform float uDone;
uniform float uPixels;
out float vDone;
out float vHead;
void main() {
  vHead = step(1.5, part);
  vDone = max(vHead, step(part, uDone + 0.004));
  vec3 place = mix(position, uHead, vHead);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(place, 1.0);
  // Never hidden by a rock in front.
  gl_Position.z -= 0.02 * gl_Position.w;
  gl_PointSize = uPixels * mix(15.0, 26.0, vHead);
}`;
const markFragment = /* glsl */ `#version 300 es
precision highp float;
uniform vec3 uAccent;
uniform vec3 uLine;
uniform vec3 uBackground;
in float vDone;
in float vHead;
out vec4 color;
void main() {
  float away = length(gl_PointCoord - 0.5) * 2.0;
  float inner = mix(0.5, 0.42, vHead);
  vec3 middle = mix(uBackground, uAccent, vDone);
  vec3 ring = mix(mix(uLine, uAccent, vDone), uBackground, vHead);
  vec3 result = mix(middle, ring, smoothstep(inner - 0.08, inner, away));
  float halo = vHead * step(0.68, away);
  result = mix(result, uAccent, halo);
  color = vec4(result, (1.0 - smoothstep(mix(0.8, 0.9, vHead), mix(0.9, 1.0, vHead), away)) * mix(1.0, 0.35, halo));
}`;

const points = route as [number, number, number][];

export const startHike = async (root: HTMLElement) => {
  const terrain = await createTerrain(root);
  const { canvas, camera, uniforms, renderer, scene, gl } = terrain;
  const label = root.querySelector<HTMLElement>('[data-altitude]')!;
  const stages = [...root.querySelectorAll<HTMLElement>('[data-stage]')];
  const parts = stages.map((stage) => Number(stage.dataset.stage));
  const numbers = new Intl.NumberFormat(document.documentElement.lang === 'de' ? 'de-CH' : 'en');

  const extra = {
    uAccent: uniforms.uAccent,
    uLine: uniforms.uLine,
    uBackground: uniforms.uBackground,
    uDone: { value: 0 },
    uHead: { value: [0, 0, 0] },
    uPixels: { value: renderer.dpr },
    uThickness: { value: 4 },
  };
  const at = (part: number) => {
    const place = Math.min(1, Math.max(0, part)) * (points.length - 1);
    const i = Math.min(points.length - 2, Math.floor(place));
    return [0, 1, 2].map(
      (k) => points[i]![k]! + (points[i + 1]![k]! - points[i]![k]!) * (place - i),
    ) as [number, number, number];
  };

  const line = new Polyline(gl, {
    points: points.map((point) => new Vec3(...toScene(...point, 30))),
    fragment: pathFragment,
    uniforms: extra,
  });
  line.mesh.frustumCulled = false;
  line.mesh.program.cullFace = false as unknown as GLenum;
  line.mesh.renderOrder = 1;
  line.mesh.setParent(scene);

  const marks = new Mesh(gl, {
    mode: gl.POINTS,
    geometry: new Geometry(gl, {
      position: {
        size: 3,
        data: new Float32Array([...parts, 0].flatMap((part) => toScene(...at(part), 40))),
      },
      part: { size: 1, data: new Float32Array([...parts, 2]) },
    }),
    program: new Program(gl, {
      vertex: markVertex,
      fragment: markFragment,
      uniforms: extra,
      transparent: true,
      depthWrite: false,
    }),
    frustumCulled: false,
    renderOrder: 2,
  });
  marks.setParent(scene);

  const motion = createMotion({ part: 0, spacing: 1 }, { part: 4, spacing: 5 });
  const { current, target, still } = motion;
  let frame = 0;
  let before = 0;
  let visible = false;

  const draw = (now: number) => {
    // On busy computers, the time of a picture can be before the time of the request for it.
    const seconds = Math.min(0.05, Math.max(0, (now - before) / 1000));
    before = now;
    const moving = motion.step(seconds);
    const { part } = current;
    const [x, height, z] = at(part);
    const head = toScene(x, height, z, 45);
    extra.uDone.value = part;
    extra.uHead.value = head;
    uniforms.uSpacingMix.value = current.spacing;
    // The width of the line depends on the size of the map.
    line.resize();

    // Starts above the lake in the south-east, and ends with a wide view of the top.
    const angle = 2.45 - part * 1.15;
    const pitch = 0.5 - part * 0.1;
    const away = (canvas.clientWidth < 600 ? 11.5 : 9.5) + part * part * 2.5;
    const middle = [head[0] * 0.75, head[1] * 0.75 + 0.1, head[2] * 0.75] as const;
    camera.position.set(
      middle[0] + Math.sin(angle) * Math.cos(pitch) * away,
      middle[1] + Math.sin(pitch) * away,
      middle[2] - Math.cos(angle) * Math.cos(pitch) * away,
    );
    camera.lookAt([...middle]);
    camera.updateMatrixWorld();
    renderer.render({ scene, camera });

    const onScreen = new Vec3(...head);
    camera.project(onScreen);
    label.textContent = `${numbers.format(Math.round(height))} m`;
    label.style.translate = `${((onScreen.x + 1) / 2) * canvas.clientWidth + 18}px ${((1 - onScreen.y) / 2) * canvas.clientHeight - 14}px`;
    frame = visible && moving ? requestAnimationFrame(draw) : 0;
  };
  const redraw = () => {
    if (frame || !visible) return;
    before = performance.now() - 16;
    frame = requestAnimationFrame(draw);
  };

  /** Follows the stage that is being read. Between two stages, the way is shared out evenly. */
  const follow = () => {
    // On phones, the map covers the upper part of the window.
    const small = innerWidth < 900;
    const line = innerHeight * (small ? 0.72 : 0.5);
    const middles = stages.map((stage) => {
      const box = stage.getBoundingClientRect();
      return box.top + box.height / 2;
    });
    let active = 0;
    let part = parts[0]!;
    middles.forEach((middle, i) => {
      if (middle > line) return;
      const next = middles[i + 1];
      const share = next === undefined ? 0 : Math.min(1, (line - middle) / (next - middle));
      part = parts[i]! + ((parts[i + 1] ?? parts[i]!) - parts[i]!) * share;
      active = share > 0.5 ? i + 1 : i;
    });
    target.part = part;
    stages.forEach((stage, i) => stage.toggleAttribute('data-active', i === active));
    redraw();
  };

  terrain.watch({
    theme: () => {
      const spacing = getSpacing();
      uniforms.uSpacingFrom.value = uniforms.uSpacingTo.value = spacing;
      redraw();
    },
    scroll: follow,
    visible: (value) => {
      visible = value;
      if (value && still.matches) current.part = target.part;
      redraw();
    },
  });
};
