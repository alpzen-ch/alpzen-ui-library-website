import { Button, makeStyles } from '@alpzen/react-components';
import { setSetting } from '../lib/settings';
import { SiteProvider } from '../lib/SiteProvider';
import { Icon } from './Icon';

const useStyles = makeStyles({
  // The style sheet decides, so that the right icon is there before the script runs.
  sun: { display: 'var(--site-show-sun)' },
  moon: { display: 'var(--site-show-moon)' },
});

const Toggle = () => {
  const styles = useStyles();
  return (
    <Button
      appearance="subtle"
      aria-label="Switch between light and dark"
      icon={
        <>
          <span className={styles.sun}>
            <Icon name="sun" />
          </span>
          <span className={styles.moon}>
            <Icon name="moon" />
          </span>
        </>
      }
      onClick={() => {
        const isDark = getComputedStyle(document.documentElement).colorScheme === 'dark';
        setSetting('scheme', isDark ? 'light' : 'dark');
      }}
    />
  );
};

export const SchemeButton = () => (
  <SiteProvider>
    <Toggle />
  </SiteProvider>
);
