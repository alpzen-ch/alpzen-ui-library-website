# Alpzen UI website

One page about the [Alpzen UI Library](https://github.com/alpzen-ch/alpzen-ui-library), made with
[Astro](https://astro.build) and the components themselves.

> **Do not publish the site before `@alpzen/react-components` is on npm.** The install command on the
> page does not work until then.

## Development

Requires Node.js 24.

```sh
npm install
npm run dev      # http://localhost:4321
npm run check    # types
npm run build    # static files in dist/
npm run format
```

## Version of the library

Until the first release, the library comes from a file in `vendor/`. After it, use npm:

```sh
npm uninstall @alpzen/react-components
npm install @alpzen/react-components
git rm -r vendor
```

## How it works

- **Themes:** `src/lib/themes.ts` writes all themes, brands and densities into one style sheet as
  `--site-…` variables. Attributes of `<html>` choose between them, so nothing flashes.
- **Languages:** `src/i18n` has all texts, English at `/` and German at `/de/`. Both pages use
  `src/components/Page.astro`, and a missing translation is a type error.
- **The mountain:** `src/scripts` draws the terrain of Mount Pilatus with
  [OGL](https://github.com/oframe/ogl), a small WebGL library. `terrain.ts` has the contour lines, whose
  colors come from the theme and whose spacing comes from the density. `hero.ts` and `weather.ts` add the
  map behind the headline with sun, moon, lights and fog. `hike.ts` is the way through the roadmap.
  Without WebGL 2, the page works without them.
- **Its data:** `scripts/build-terrain.mjs` made the heights from swissALTI3D, © swisstopo.
  `scripts/build-route.mjs` calculates the way up from them. It is not an official trail.
- **Motion:** in CSS where possible, and none of it with `prefers-reduced-motion`.
- **Islands:** every React island is wrapped in `SiteProvider`, which passes these variables to the
  components.
- **Styles of the components:** `src/lib/componentStyles.tsx` puts them into the `<head>` during the
  build. Add new islands to its list, otherwise they have no styles until React starts.

## Going live

Cloudflare Pages publishes every push to `main` at <https://ui.alpzen-group.ch>. The build command is
`npm run build` and the output directory `dist`. The address is also set as `site` in
`astro.config.mjs`.

`public/og-en.png` and `public/og-de.png` are the pictures that show up when someone shares the link.
