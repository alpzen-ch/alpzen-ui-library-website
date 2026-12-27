import { Avatar } from '@alpzen/react-components';
import { SiteProvider } from '../lib/SiteProvider';

/** Decorative, because the name is next to it. */
export const MakerAvatar = () => (
  <SiteProvider style={{ display: 'inline-block' }}>
    <Avatar name="Tim Ineichen" size="extra-large" aria-hidden />
  </SiteProvider>
);
