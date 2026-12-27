import { Button, makeStyles, mergeClasses, tokens } from '@alpzen/react-components';
import { useEffect, useState } from 'react';
import { texts } from '../i18n';
import type { Locale } from '../i18n';
import { SiteProvider } from '../lib/SiteProvider';
import { Icon } from './Icon';

export const command = 'npm install @alpzen/react-components';

const useStyles = makeStyles({
  root: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: tokens.spacingS,
    boxSizing: 'border-box',
    maxWidth: '100%',
    padding: tokens.spacingXS,
    paddingInlineStart: tokens.spacingL,
    color: tokens.colorNeutralForeground1,
    backgroundColor: tokens.colorNeutralBackground1,
    borderRadius: tokens.borderRadiusLarge,
    cornerShape: tokens.cornerShapeSmooth,
    boxShadow: tokens.elevationCard,
  },
  code: {
    minWidth: 0,
    overflowWrap: 'anywhere',
    fontFamily: tokens.fontFamilyMonospace,
    fontSize: tokens.fontSizeBase300,
    lineHeight: tokens.lineHeightBase300,
  },
  copied: { color: tokens.colorSuccessForeground },
});

const Command = ({ locale }: { locale: Locale }) => {
  const t = texts[locale].copy;
  const styles = useStyles();
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  useEffect(() => {
    if (status === 'idle') return undefined;
    const timer = setTimeout(() => setStatus('idle'), 2500);
    return () => clearTimeout(timer);
  }, [status]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setStatus('copied');
    } catch {
      setStatus('failed');
    }
  };
  return (
    <div className={styles.root}>
      <code className={styles.code}>{command}</code>
      <Button
        appearance="subtle"
        aria-label={t.label}
        className={mergeClasses(status === 'copied' && styles.copied)}
        icon={<Icon name={status === 'copied' ? 'check' : 'copy'} />}
        onClick={() => void copy()}
      />
      <span role="status" className="visually-hidden">
        {status === 'copied' && t.done}
        {status === 'failed' && t.failed}
      </span>
    </div>
  );
};

export const InstallCommand = ({ locale }: { locale: Locale }) => (
  <SiteProvider>
    <Command locale={locale} />
  </SiteProvider>
);
