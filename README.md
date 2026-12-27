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
- **Islands:** every React island is wrapped in `SiteProvider`, which passes these variables to the
  components.
- **Styles of the components:** `src/lib/componentStyles.tsx` puts them into the `<head>` during the
  build. Add new islands to its list, otherwise they have no styles until React starts.

## Going live

Every push to `main` publishes the site to GitHub Pages at <https://ui.alpzen-group.ch>. In the settings
of the repository, the source of Pages has to be "GitHub Actions" and the custom domain
`ui.alpzen-group.ch`. The address is also set as `site` in `astro.config.mjs`.

`public/og.png` is the picture that shows up when someone shares the link.
