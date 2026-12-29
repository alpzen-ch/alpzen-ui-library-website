// Only runs during the build. Creates the style sheet with all themes.
import {
  alpzenBrand,
  createDarkTheme,
  createLightTheme,
  densityTokens,
} from '@alpzen/react-components';
import type { BrandVariants, PartialTheme } from '@alpzen/react-components';
import { defaults } from './settings';
import type { Settings } from './settings';

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const fromLinear = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

const luminance = (rgb: number[]) => 0.2126 * rgb[0]! + 0.7152 * rgb[1]! + 0.0722 * rgb[2]!;

const toOklab = (hex: string) => {
  const [r, g, b] = channels(hex).map(toLinear) as [number, number, number];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return {
    lightness: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  };
};

const oklabToLinear = (lightness: number, a: number, b: number) => {
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
};

const toHex = (rgb: number[]) =>
  `#${rgb
    .map((c) =>
      Math.round(fromLinear(Math.min(1, Math.max(0, c))) * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;

/** The Alpzen ramp in another hue. Every step keeps its luminance, and with it the contrast. */
const createRamp = (hue: number, saturation = 1): BrandVariants =>
  Object.fromEntries(
    Object.entries(alpzenBrand).map(([step, hex]) => {
      const { a, b } = toOklab(hex);
      const target = luminance(channels(hex).map(toLinear));
      const angle = (hue * Math.PI) / 180;
      let chroma = Math.hypot(a, b) * saturation;
      for (; ; chroma *= 0.96) {
        const at = (lightness: number) =>
          oklabToLinear(lightness, chroma * Math.cos(angle), chroma * Math.sin(angle));
        let [low, high] = [0, 1];
        for (let i = 0; i < 30; i++) {
          const middle = (low + high) / 2;
          if (luminance(at(middle)) < target) low = middle;
          else high = middle;
        }
        const rgb = at(low);
        if (rgb.every((c) => c >= -0.0005 && c <= 1.0005)) return [step, toHex(rgb)];
      }
    }),
  ) as unknown as BrandVariants;

export const brands: Record<Settings['brand'], BrandVariants> = {
  blue: alpzenBrand,
  green: createRamp(160),
  violet: createRamp(292, 1.15),
  berry: createRamp(5, 1.15),
};

const declarations = (theme: PartialTheme) =>
  Object.entries(theme)
    // Some tokens refer to others. Outside of a provider, these have the prefix of the site.
    .map(([name, value]) => `--site-${name}:${value.replaceAll('--alp-', '--site-')}`)
    .join(';');

/** Tokens of the second theme that differ from the first. */
const difference = (base: PartialTheme, theme: PartialTheme): PartialTheme =>
  Object.fromEntries(
    Object.entries(theme).filter(([name, value]) => base[name as keyof PartialTheme] !== value),
  );

const base = createLightTheme(brands[defaults.brand]);
// The default applies without an attribute. It comes first, so that the others replace it.
const isDefault = (name: string) => name === defaults.brand;
const ordered = Object.entries(brands).sort(([a], [b]) => +isDefault(b) - +isDefault(a));

const rules = ordered.flatMap(([name, brand]) => {
  const selector = isDefault(name) ? ':root' : `:root[data-brand=${name}]`;
  const light = createLightTheme(brand);
  const dark = declarations(difference(light, createDarkTheme(brand)));
  return [
    `${selector}{${declarations(isDefault(name) ? light : difference(base, light))}}`,
    `@media (prefers-color-scheme:dark){${selector}:not([data-scheme=light]){${dark}}}`,
    `${selector}[data-scheme=dark]{${dark}}`,
  ];
});

export const themeStyles = [
  ...rules,
  `:root[data-density=compact]{${declarations(densityTokens.compact)}}`,
  `:root[data-density=spacious]{${declarations(densityTokens.spacious)}}`,
].join('\n');
