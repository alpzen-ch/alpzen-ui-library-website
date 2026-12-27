import {
  AlpzenProvider,
  createDOMRenderer,
  RendererProvider,
  tokens,
} from '@alpzen/react-components';
import type { AlpzenProviderProps, PartialTheme } from '@alpzen/react-components';

/** Shared by all islands. The build writes the styles it collected into the page. */
export const renderer = createDOMRenderer(typeof document === 'undefined' ? undefined : document);

// Points every token to the style sheet of the site, which knows the chosen theme.
const siteTheme = Object.fromEntries(
  Object.keys(tokens).map((name) => [name, `var(--site-${name})`]),
) as PartialTheme;

/** Goes around every island, because each one is a React app of its own. */
export const SiteProvider = ({ style, ...rest }: AlpzenProviderProps) => (
  <RendererProvider renderer={renderer}>
    <AlpzenProvider
      theme={siteTheme}
      style={{ backgroundColor: 'transparent', ...style }}
      {...rest}
    />
  </RendererProvider>
);
