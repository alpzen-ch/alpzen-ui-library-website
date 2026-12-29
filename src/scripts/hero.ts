// The map behind the headline. Pointing at it clears the fog and marks the height. Without a mouse
// or with reduced motion, it only draws when something changes.
import { Vec3 } from 'ogl';
import {
  createMotion,
  createTerrain,
  exaggeration,
  getSpacing,
  isDark,
  lake,
  summit,
} from './terrain';
import { addWeather, fogLevel } from './weather';

export const startHero = async (root: HTMLElement) => {
  const terrain = await createTerrain(root);
  const { canvas, camera, uniforms, renderer, scene, heightAt } = terrain;
  const weather = addWeather(terrain);
  const label = root.querySelector<HTMLElement>('[data-height]')!;
  const area = root.parentElement!;
  const hasMouse = matchMedia('(hover: hover) and (pointer: fine)');
  const numbers = new Intl.NumberFormat(document.documentElement.lang === 'de' ? 'de-CH' : 'en');

  const night = isDark() ? 1 : 0;
  const motion = createMotion(
    {
      rise: 0,
      spacing: 1,
      marked: 0,
      turn: 0,
      tilt: 0,
      scroll: 0,
      night,
      fog: 0,
      x: 3,
      z: -1,
      hole: 0,
    },
    {
      rise: 1.6,
      spacing: 5,
      marked: 9,
      turn: 3,
      tilt: 3,
      scroll: 8,
      night: 2.2,
      fog: 0.9,
      x: 5,
      z: 5,
      hole: 2.4,
    },
  );
  const { current, target, still } = motion;
  Object.assign(target, { rise: 1, fog: 1 });

  let frame = 0;
  let before = 0;
  let visible = true;
  // How many pictures in a row took too long. On slow devices, the fog stands still.
  let slow = 0;
  const pointer = { x: 0, y: 0, inside: false };

  /** Marks the height under the pointer all around the mountain, and clears the fog there. */
  const point = () => {
    const box = canvas.getBoundingClientRect();
    const x = ((pointer.x - box.left) / box.width) * 2 - 1;
    const y = 1 - ((pointer.y - box.top) / box.height) * 2;
    let found: number | undefined;
    let place: [number, number] | undefined;
    if (Math.abs(x) < 1 && Math.abs(y) < 1) {
      const from = camera.position;
      const ray = new Vec3(x, y, 0.5);
      camera.unproject(ray);
      ray.sub(from).normalize();
      for (let distance = 6; distance < 34; distance += 0.04) {
        const [px, pz] = [from.x + ray.x * distance, from.z + ray.z * distance];
        const height = heightAt(px, pz);
        if (height === undefined) continue;
        const level = from.y + ray.y * distance;
        if (!place && level <= fogLevel) place = [px, pz];
        if (level <= (height - lake) * 0.001 * exaggeration * current.rise) {
          found = height;
          place ??= [px, pz];
          break;
        }
      }
    }
    if (place) {
      // Opens where the pointer is, instead of moving there from the last place.
      if (current.hole < 0.05) [current.x, current.z] = place;
      [target.x, target.z] = place;
    }
    target.hole = place ? 2.1 : 0;
    const isLand = found !== undefined && found > lake + 5;
    target.marked = isLand ? 1 : 0;
    label.hidden = !isLand;
    if (isLand) {
      uniforms.uMarked.value = found!;
      label.textContent = `${numbers.format(Math.round(found!))} m`;
      label.style.translate = `${pointer.x - box.left + 14}px ${pointer.y - box.top - 34}px`;
    }
  };

  const draw = (now: number) => {
    const drifts = hasMouse.matches && !still.matches && slow < 15 && current.scroll < 0.95;
    const wait = now - before;
    // Fog alone is slow enough for 30 pictures a second.
    if (drifts && wait < 30 && !pointer.inside && current.rise > 0.99) {
      frame = requestAnimationFrame(draw);
      return;
    }
    if (slow < 15) slow = wait > 70 ? slow + 1 : 0;
    // On busy computers, the time of a picture can be before the time of the request for it.
    const seconds = Math.min(0.05, Math.max(0, wait / 1000));
    before = now;
    const moving = motion.step(seconds);
    if (drifts) weather.uTime.value += seconds;

    uniforms.uRise.value = current.rise;
    uniforms.uReveal.value = lake + (summit + 100 - lake) * current.rise;
    uniforms.uSpacingMix.value = current.spacing;
    uniforms.uMarkedStrength.value = current.marked;
    weather.uNight.value = current.night;
    weather.uScroll.value = current.scroll;
    weather.uFog.value = current.fog * (1 - current.scroll);
    weather.uHole.value = [current.x, current.z, current.hole];
    weather.uSize.value = [canvas.width, canvas.height];
    weather.uPixels.value = renderer.dpr;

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
    camera.updateMatrixWorld();
    if (pointer.inside) point();
    renderer.render({ scene, camera });
    frame = visible && (moving || drifts) ? requestAnimationFrame(draw) : 0;
  };
  const redraw = () => {
    if (frame || !visible) return;
    before = performance.now() - 16;
    frame = requestAnimationFrame(draw);
  };

  terrain.watch({
    theme: () => {
      target.night = isDark() ? 1 : 0;
      const spacing = getSpacing();
      if (spacing !== uniforms.uSpacingTo.value) {
        uniforms.uSpacingFrom.value = uniforms.uSpacingTo.value;
        uniforms.uSpacingTo.value = spacing;
        current.spacing = 0;
      }
      redraw();
    },
    scroll: () => {
      target.scroll = still.matches ? 0 : Math.min(1, scrollY / Math.max(1, area.offsetHeight));
      redraw();
    },
    visible: (value) => {
      visible = value;
      redraw();
    },
  });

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
    Object.assign(target, { marked: 0, turn: 0, tilt: 0, hole: 0 });
    redraw();
  });
};
