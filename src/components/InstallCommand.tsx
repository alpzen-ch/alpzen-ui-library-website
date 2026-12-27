import { Button, makeStyles, mergeClasses, tokens } from '@alpzen/react-components';
import { useEffect, useState } from 'react';
import { texts } from '../i18n';
import type { Locale } from '../i18n';
import { SiteProvider } from '../lib/SiteProvider';
import { Icon } from './Icon';

const installCommand = 'npm install @alpzen/react-components';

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
  lines: {
    alignItems: 'flex-start',
    padding: tokens.spacingM,
    paddingInlineStart: tokens.spacingXL,
  },
  text: { paddingBlock: tokens.spacingS, whiteSpace: 'pre-line' },
  copied: { color: tokens.colorSuccessForeground },
});

interface CopyTextProps {
  text: string;
  /** Accessible name of the button. */
  label: string;
  locale: Locale;
}

const CopyBox = ({ text, label, locale }: CopyTextProps) => {
  const t = texts[locale].copy;
  const multiline = text.includes('\n');
  const styles = useStyles();
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  useEffect(() => {
    if (status === 'idle') return undefined;
    const timer = setTimeout(() => setStatus('idle'), 2500);
    return () => clearTimeout(timer);
  }, [status]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setStatus('copied');
    } catch {
      setStatus('failed');
    }
  };
  return (
    <div className={mergeClasses(styles.root, multiline && styles.lines)}>
      <code className={mergeClasses(styles.code, multiline && styles.text)}>{text}</code>
      <Button
        appearance="subtle"
        aria-label={label}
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

/** Text with a button that copies it. */
export const CopyText = (props: CopyTextProps) => (
  <SiteProvider>
    <CopyBox {...props} />
  </SiteProvider>
);

export const InstallCommand = ({ locale }: { locale: Locale }) => (
  <CopyText text={installCommand} label={texts[locale].copy.label} locale={locale} />
);
