import { Button } from '@alpzen/react-components';
import type { ReactNode } from 'react';
import { SiteProvider } from '../lib/SiteProvider';

interface LinkButtonProps {
  href: string;
  appearance: 'primary' | 'secondary' | 'subtle';
  size?: 'medium' | 'large';
  children?: ReactNode;
}

/** Link that looks like a button. Works without a script, so it needs no `client:` directive. */
export const LinkButton = ({ size = 'medium', ...rest }: LinkButtonProps) => (
  <SiteProvider style={{ display: 'inline-block' }}>
    <Button as="a" size={size} {...rest} />
  </SiteProvider>
);
