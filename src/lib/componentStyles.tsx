// Only runs during the build.
import { renderToStyleElements } from '@alpzen/react-components';
import { renderToStaticMarkup } from 'react-dom/server';
import { Demo } from '../components/Demo';
import { InstallCommand } from '../components/InstallCommand';
import { LinkButton } from '../components/LinkButton';
import { MakerAvatar } from '../components/MakerAvatar';
import { Playground } from '../components/Playground';
import { SchemeButton } from '../components/SchemeButton';
import { renderer } from './SiteProvider';

/**
 * Styles of all components on the page, for its <head>. Astro sends the head before it renders
 * the islands, so they are rendered here once in advance. Without this, the components would have
 * no styles until React starts. Add new islands to the list.
 */
export const getComponentStyles = (): string => {
  renderToStaticMarkup(
    <>
      <Demo locale="en" />
      <Playground locale="en" />
      <InstallCommand locale="en" />
      <SchemeButton locale="en" />
      {(['primary', 'secondary', 'subtle'] as const).map((appearance) => (
        <LinkButton key={appearance} href="/" appearance={appearance} size="large" />
      ))}
      <LinkButton href="/" appearance="subtle" />
      <MakerAvatar />
    </>,
  );
  return renderToStaticMarkup(<>{renderToStyleElements(renderer)}</>);
};
