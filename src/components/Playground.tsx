import {
  Avatar,
  Button,
  Card,
  Field,
  Input,
  makeStyles,
  MessageBar,
  ProgressBar,
  Select,
  Switch,
  Tab,
  TabList,
  ToastProvider,
  tokens,
  typography,
  useToastController,
} from '@alpzen/react-components';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { texts } from '../i18n';
import type { Locale, Texts } from '../i18n';
import { SiteProvider } from '../lib/SiteProvider';
import { Icon } from './Icon';

const useStyles = makeStyles({
  // The tabs scroll on phones. The padding leaves space for the focus ring.
  tabs: { margin: '-4px', padding: '4px', overflowX: 'auto', scrollbarWidth: 'none' },
  main: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr)',
    gap: tokens.spacingXXL,
    '@media (min-width: 760px)': { gridTemplateColumns: 'minmax(0, 1fr) 264px' },
  },
  stage: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr)',
    placeItems: 'center',
    boxSizing: 'border-box',
    minHeight: '280px',
    padding: tokens.spacingXXL,
    backgroundColor: tokens.colorNeutralBackground2,
    borderRadius: tokens.borderRadiusLarge,
  },
  controls: { display: 'grid', alignContent: 'start', gap: tokens.spacingL },
  switch: { width: '100%', justifyContent: 'space-between' },
  wide: { boxSizing: 'border-box', width: '100%', maxWidth: '460px' },
  progress: { display: 'grid', justifyItems: 'start', gap: tokens.spacingL },
  progressText: { ...typography.body, fontVariantNumeric: 'tabular-nums' },
  footer: { display: 'flex', alignItems: 'start', gap: tokens.spacingS },
  code: {
    flexGrow: 1,
    minWidth: 0,
    margin: 0,
    paddingBlock: tokens.spacingXS,
    whiteSpace: 'pre-wrap',
    overflowWrap: 'anywhere',
    color: tokens.colorNeutralForeground1,
    fontFamily: tokens.fontFamilyMonospace,
    fontSize: tokens.fontSizeBase300,
    lineHeight: tokens.lineHeightBase300,
  },
  value: { color: tokens.colorBrandForeground1 },
});

type Values = Record<string, string | boolean>;
type Words = Texts['playground'];

interface Control {
  name: string;
  /** The first one is the default of the component and stays out of the code. */
  options?: readonly string[];
  /** A text that visitors can write. */
  text?: boolean;
  initial: string | boolean;
}

interface Example {
  name: string;
  controls: readonly Control[];
  Preview: (props: { values: Values; words: Words }) => ReactNode;
  /** Children, and props that are not controls. */
  code: (values: Values, words: Words, props: string) => string;
}

const intents = ['info', 'success', 'warning', 'error'] as const;
type Intent = (typeof intents)[number];

const ToastPreview = ({ values, words }: { values: Values; words: Words }) => {
  const { showToast } = useToastController();
  return (
    <Button
      appearance="primary"
      onClick={() =>
        showToast({
          intent: values.intent as Intent,
          title: words.toastTitle,
          ...(values.body && { body: words.toastBody }),
          ...(values.action && { action: <Button size="small">{words.undo}</Button> }),
        })
      }
    >
      {words.showToast}
    </Button>
  );
};

const MessageBarPreview = ({ values, words }: { values: Values; words: Words }) => {
  const styles = useStyles();
  const [open, setOpen] = useState(true);
  return open ? (
    <MessageBar
      className={styles.wide}
      intent={values.intent as Intent}
      title={words.barTitle}
      actions={
        values.actions ? (
          <Button size="small" appearance="outline">
            {words.barAction}
          </Button>
        ) : undefined
      }
      onDismiss={values.onDismiss ? () => setOpen(false) : undefined}
      dismissLabel={words.dismiss}
    >
      {words.barText}
    </MessageBar>
  ) : (
    <Button onClick={() => setOpen(true)}>{words.showAgain}</Button>
  );
};

const ProgressPreview = ({ values, words }: { values: Values; words: Words }) => {
  const styles = useStyles();
  const [percent, setPercent] = useState(40);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running) return undefined;
    const timer = setInterval(() => setPercent((value) => Math.min(100, value + 4)), 90);
    return () => clearInterval(timer);
  }, [running]);
  useEffect(() => {
    if (percent === 100) setRunning(false);
  }, [percent]);
  return (
    <div className={`${styles.wide} ${styles.progress}`}>
      <span className={styles.progressText}>
        {percent === 100 ? words.uploaded : `${words.uploading} ${percent} %`}
      </span>
      <ProgressBar
        aria-label={words.uploading}
        value={percent}
        max={100}
        color={percent === 100 ? 'success' : (values.color as 'brand')}
        thickness={values.thickness as 'medium'}
      />
      <Button
        disabledFocusable={running}
        onClick={() => {
          setPercent(0);
          setRunning(true);
        }}
      >
        {words.start}
      </Button>
    </div>
  );
};

const examples: readonly Example[] = [
  {
    name: 'Button',
    controls: [
      { name: 'children', text: true, initial: '' },
      {
        name: 'appearance',
        options: ['secondary', 'primary', 'outline', 'subtle', 'transparent'],
        initial: 'primary',
      },
      { name: 'size', options: ['medium', 'small', 'large'], initial: 'large' },
      { name: 'shape', options: ['rounded', 'circular', 'square'], initial: 'circular' },
      { name: 'icon', initial: true },
    ],
    Preview: ({ values, words }) => (
      <Button
        appearance={values.appearance as 'primary'}
        size={values.size as 'medium'}
        shape={values.shape as 'rounded'}
        icon={values.icon ? <Icon name="mail" /> : undefined}
      >
        {values.children || words.button}
      </Button>
    ),
    code: ({ children, icon }, words, props) =>
      `<Button${props}${icon ? ' icon={<MailIcon />}' : ''}>\n  ${children || words.button}\n</Button>`,
  },
  {
    name: 'Toast',
    controls: [
      { name: 'intent', options: intents, initial: 'success' },
      { name: 'body', initial: true },
      { name: 'action', initial: true },
    ],
    Preview: ToastPreview,
    code: ({ intent, body, action }, words) =>
      [
        'const { showToast } = useToastController();',
        '',
        'showToast({',
        ...(intent === 'info' ? [] : [`  intent: "${intent as string}",`]),
        `  title: "${words.toastTitle}",`,
        ...(body ? [`  body: "${words.toastBody}",`] : []),
        ...(action ? [`  action: <Button size="small">${words.undo}</Button>,`] : []),
        '});',
      ].join('\n'),
  },
  {
    name: 'MessageBar',
    controls: [
      { name: 'intent', options: intents, initial: 'warning' },
      { name: 'actions', initial: true },
      { name: 'onDismiss', initial: false },
    ],
    Preview: MessageBarPreview,
    code: ({ actions, onDismiss }, words, props) =>
      [
        `<MessageBar${props}`,
        `  title="${words.barTitle}"`,
        ...(actions
          ? [`  actions={<Button size="small" appearance="outline">${words.barAction}</Button>}`]
          : []),
        ...(onDismiss ? ['  onDismiss={hide}'] : []),
        '>',
        `  ${words.barText}`,
        '</MessageBar>',
      ].join('\n'),
  },
  {
    name: 'ProgressBar',
    controls: [
      { name: 'color', options: ['brand', 'success', 'warning', 'danger'], initial: 'brand' },
      { name: 'thickness', options: ['medium', 'large'], initial: 'large' },
    ],
    Preview: ProgressPreview,
    code: (_, words, props) =>
      `<ProgressBar${props} aria-label="${words.uploading}" value={percent} max={100} />`,
  },
  {
    name: 'Avatar',
    controls: [
      { name: 'name', text: true, initial: 'Anna Keller' },
      {
        name: 'size',
        options: ['medium', 'small', 'large', 'extra-large'],
        initial: 'extra-large',
      },
      { name: 'shape', options: ['circular', 'rounded'], initial: 'circular' },
      { name: 'color', options: ['neutral', 'brand'], initial: 'brand' },
    ],
    Preview: ({ values }) => (
      <Avatar
        name={(values.name as string) || 'Anna Keller'}
        size={values.size as 'medium'}
        shape={values.shape as 'circular'}
        color={values.color as 'neutral'}
      />
    ),
    code: ({ name }, _, props) => `<Avatar name="${(name as string) || 'Anna Keller'}"${props} />`,
  },
];

const initialValues = Object.fromEntries(
  examples.map(({ name, controls }) => [
    name,
    Object.fromEntries(controls.map((control) => [control.name, control.initial])),
  ]),
) as Record<string, Values>;

/** Props that differ from the default, as they stand in JSX. */
const getProps = ({ controls }: Example, values: Values) =>
  controls
    .filter(({ name, options }) => options && values[name] !== options[0])
    .map(({ name }) => ` ${name}="${values[name] as string}"`)
    .join('');

const Content = ({ locale }: { locale: Locale }) => {
  const styles = useStyles();
  const words = texts[locale].playground;
  const [selected, setSelected] = useState('Button');
  const [all, setAll] = useState(initialValues);
  const [copied, setCopied] = useState('');

  const example = examples.find(({ name }) => name === selected)!;
  const values = all[selected]!;
  const change = (name: string, value: string | boolean) =>
    setAll((before) => ({ ...before, [selected]: { ...before[selected], [name]: value } }));
  const code = example.code(values, words, getProps(example, values));

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(code);
    } catch {
      setCopied('');
    }
  };
  return (
    <Card>
      <div className={styles.tabs}>
        <TabList
          aria-label={words.components}
          selectedValue={selected}
          onTabSelect={(_, data) => setSelected(data.value)}
          selectTabOnFocus
        >
          {examples.map(({ name }) => (
            <Tab key={name} id={`play-${name}`} value={name} aria-controls="play-panel">
              {name}
            </Tab>
          ))}
        </TabList>
      </div>
      <div
        id="play-panel"
        role="tabpanel"
        aria-labelledby={`play-${selected}`}
        className={styles.main}
      >
        <div className={styles.stage}>
          <example.Preview key={selected} values={values} words={words} />
        </div>
        <div className={styles.controls}>
          {example.controls.map(({ name, options, text }) =>
            options ? (
              <Field key={selected + name} label={name}>
                <Select
                  value={values[name] as string}
                  onChange={(event) => change(name, event.target.value)}
                >
                  {options.map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </Select>
              </Field>
            ) : text ? (
              <Field key={selected + name} label={name}>
                <Input
                  value={values[name] as string}
                  placeholder={name === 'children' ? words.button : 'Anna Keller'}
                  maxLength={24}
                  onChange={(_, data) => change(name, data.value)}
                />
              </Field>
            ) : (
              <Switch
                key={selected + name}
                className={styles.switch}
                label={name}
                labelPosition="before"
                checked={values[name] as boolean}
                onChange={(_, data) => change(name, data.checked)}
              />
            ),
          )}
        </div>
      </div>
      <div className={styles.footer}>
        <pre className={styles.code}>
          {code.split(/("[^"]*")/).map((part, i) =>
            i % 2 ? (
              <span key={i} className={styles.value}>
                {part}
              </span>
            ) : (
              part
            ),
          )}
        </pre>
        <Button
          appearance="subtle"
          aria-label={words.copy}
          icon={<Icon name={copied === code ? 'check' : 'copy'} />}
          onClick={() => void copy()}
        />
        <span role="status" className="visually-hidden">
          {copied === code && texts[locale].copy.done}
        </span>
      </div>
    </Card>
  );
};

/** Visitors change a component and take its code with them. */
export const Playground = ({ locale }: { locale: Locale }) => (
  <SiteProvider>
    {/* The invoices use the other corner. */}
    <ToastProvider
      position="bottom-start"
      label={`${texts[locale].demo.notifications} (${texts[locale].playground.title})`}
      dismissLabel={texts[locale].demo.dismiss}
    >
      <Content locale={locale} />
    </ToastProvider>
  </SiteProvider>
);
