import {
  Badge,
  Button,
  Card,
  CardFooter,
  CardHeader,
  Checkbox,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  DialogTrigger,
  Field,
  Input,
  makeStyles,
  Menu,
  MenuDivider,
  MenuItem,
  MenuPopover,
  MenuTrigger,
  Select,
  Spinner,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
  ToastProvider,
  tokens,
  Tooltip,
  typography,
  useToastController,
} from '@alpzen/react-components';
import { createContext, useContext, useState } from 'react';
import type { SyntheticEvent } from 'react';
import { texts } from '../i18n';
import type { Locale } from '../i18n';
import { setSetting, settings, useSetting } from '../lib/settings';
import type { Settings } from '../lib/settings';
import { SiteProvider } from '../lib/SiteProvider';
import { Icon } from './Icon';

interface Invoice {
  id: number;
  customer: string;
  status: 'paid' | 'pending' | 'overdue';
  amount: number;
}

const initialInvoices: Invoice[] = [
  { id: 1, customer: 'Nordwand AG', status: 'paid', amount: 4200 },
  { id: 2, customer: 'Seeblick GmbH', status: 'pending', amount: 1150 },
  { id: 3, customer: 'Gipfel Studio', status: 'overdue', amount: 890 },
];

const LocaleContext = createContext<Locale>('en');
const useDemoTexts = () => texts[useContext(LocaleContext)].demo;

/** Written by hand, because browsers do not agree on the Swiss separator. */
const formatAmount = (amount: number, locale: Locale) =>
  amount.toLocaleString('en').replaceAll(',', locale === 'de' ? '’' : ',');

const statusColor = { paid: 'success', pending: 'warning', overdue: 'danger' } as const;

const useStyles = makeStyles({
  root: { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: tokens.spacingL },
  settings: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: `${tokens.spacingM} ${tokens.spacingXXL}`,
  },
  setting: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: tokens.spacingXXS },
  settingLabel: {
    ...typography.label,
    marginInlineEnd: tokens.spacingXS,
    color: tokens.colorNeutralForeground3,
  },
  swatch: {
    display: 'block',
    width: '10px',
    height: '10px',
    borderRadius: tokens.borderRadiusCircular,
  },
  cards: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr)',
    alignItems: 'start',
    gap: tokens.spacingL,
    '@media (min-width: 900px)': { gridTemplateColumns: 'minmax(0, 8fr) minmax(0, 5fr)' },
  },
  narrow: { '@media (max-width: 480px)': { display: 'none' } },
  empty: { color: tokens.colorNeutralForeground3 },
  fields: { display: 'grid', gap: tokens.spacingL },
  switch: { width: '100%', justifyContent: 'space-between' },
});

const SettingButtons = <Name extends keyof Settings>({ name }: { name: Name }) => {
  const styles = useStyles();
  const labels = texts[useContext(LocaleContext)].settings[name] as Record<string, string>;
  const current = useSetting(name);
  const options: readonly Settings[Name][] = settings[name];
  return (
    <div role="group" aria-label={labels.label} className={styles.setting}>
      <span className={styles.settingLabel} aria-hidden>
        {labels.label}
      </span>
      {options.map((value) => (
        <Button
          key={value}
          size="small"
          appearance={current === value ? 'secondary' : 'subtle'}
          aria-pressed={current === value}
          icon={
            name === 'brand' ? (
              <span
                className={styles.swatch}
                style={{ backgroundColor: `var(--brand-${value})` }}
              />
            ) : undefined
          }
          onClick={() => setSetting(name, value)}
        >
          {labels[value]}
        </Button>
      ))}
    </div>
  );
};

const NewInvoice = ({ onCreate }: { onCreate: (customer: string, amount: number) => void }) => {
  const styles = useStyles();
  const t = useDemoTexts();
  const [open, setOpen] = useState(false);
  const [customer, setCustomer] = useState('');
  const [amount, setAmount] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const customerError = submitted && !customer.trim() ? t.customerError : undefined;
  const amountError = submitted && !(Number(amount) > 0) ? t.amountError : undefined;

  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (customer.trim() && Number(amount) > 0) {
      onCreate(customer.trim(), Number(amount));
      setOpen(false);
    }
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(_, data) => {
        setOpen(data.open);
        setSubmitted(false);
        setCustomer('');
        setAmount('');
      }}
    >
      <DialogTrigger>
        <Button appearance="primary" icon={<Icon name="add" />}>
          {t.newInvoice}
        </Button>
      </DialogTrigger>
      <DialogSurface>
        <form noValidate onSubmit={submit}>
          <DialogBody>
            <DialogTitle
              action={
                <DialogTrigger>
                  <Button appearance="subtle" aria-label={t.close} icon={<Icon name="close" />} />
                </DialogTrigger>
              }
            >
              {t.newInvoice}
            </DialogTitle>
            <DialogContent className={styles.fields}>
              <Field label={t.customer} required validationMessage={customerError}>
                <Input value={customer} onChange={(_, data) => setCustomer(data.value)} />
              </Field>
              <Field label={t.amount} required validationMessage={amountError}>
                <Input
                  type="number"
                  min={0}
                  contentAfter="CHF"
                  value={amount}
                  onChange={(_, data) => setAmount(data.value)}
                />
              </Field>
            </DialogContent>
            <DialogActions>
              <DialogTrigger>
                <Button appearance="subtle">{t.cancel}</Button>
              </DialogTrigger>
              <Button type="submit" appearance="primary">
                {t.create}
              </Button>
            </DialogActions>
          </DialogBody>
        </form>
      </DialogSurface>
    </Dialog>
  );
};

const Invoices = () => {
  const styles = useStyles();
  const locale = useContext(LocaleContext);
  const t = useDemoTexts();
  const { showToast } = useToastController();
  const [invoices, setInvoices] = useState(initialInvoices);

  const update = (id: number, change: Partial<Invoice>) =>
    setInvoices((all) => all.map((one) => (one.id === id ? { ...one, ...change } : one)));

  const remove = (invoice: Invoice) => {
    setInvoices((all) => all.filter(({ id }) => id !== invoice.id));
    showToast({
      title: t.deleted,
      body: invoice.customer,
      action: (
        <Button
          size="small"
          onClick={() => setInvoices((all) => [...all, invoice].sort((a, b) => a.id - b.id))}
        >
          {t.undo}
        </Button>
      ),
    });
  };

  return (
    <Card as="section">
      <CardHeader
        header={{ as: 'h3', children: t.invoices }}
        description={t.sample}
        action={
          <NewInvoice
            onCreate={(customer, amount) => {
              setInvoices((all) => [
                ...all,
                { id: Date.now(), customer, amount, status: 'pending' },
              ]);
              showToast({ intent: 'success', title: t.created, body: customer });
            }}
          />
        }
      />
      <Table aria-label={t.invoices}>
        <TableHeader>
          <TableRow>
            <TableHeaderCell>{t.customer}</TableHeaderCell>
            <TableHeaderCell>{t.status}</TableHeaderCell>
            <TableHeaderCell align="end" className={styles.narrow}>
              {t.amount}
            </TableHeaderCell>
            <TableHeaderCell>
              <span className="visually-hidden">{t.actions}</span>
            </TableHeaderCell>
          </TableRow>
        </TableHeader>
        <TableBody>
          {invoices.map((invoice) => (
            <TableRow key={invoice.id}>
              <TableCell>{invoice.customer}</TableCell>
              <TableCell>
                <Badge color={statusColor[invoice.status]}>{t[invoice.status]}</Badge>
              </TableCell>
              <TableCell align="end" className={styles.narrow}>
                CHF {formatAmount(invoice.amount, locale)}
              </TableCell>
              <TableCell align="end">
                <Menu positioning="below-end">
                  <MenuTrigger>
                    <Tooltip content={`${t.actionsFor} ${invoice.customer}`} relationship="label">
                      <Button size="small" appearance="subtle" icon={<Icon name="more" />} />
                    </Tooltip>
                  </MenuTrigger>
                  <MenuPopover>
                    <MenuItem
                      icon={<Icon name="check" />}
                      disabled={invoice.status === 'paid'}
                      onClick={() => {
                        update(invoice.id, { status: 'paid' });
                        showToast({ intent: 'success', title: t.markedPaid });
                      }}
                    >
                      {t.markPaid}
                    </MenuItem>
                    <MenuItem
                      icon={<Icon name="mail" />}
                      disabled={invoice.status === 'paid'}
                      onClick={() => showToast({ title: t.reminded, body: invoice.customer })}
                    >
                      {t.remind}
                    </MenuItem>
                    <MenuDivider />
                    <MenuItem
                      color="danger"
                      icon={<Icon name="delete" />}
                      onClick={() => remove(invoice)}
                    >
                      {t.delete}
                    </MenuItem>
                  </MenuPopover>
                </Menu>
              </TableCell>
            </TableRow>
          ))}
          {invoices.length === 0 && (
            <TableRow>
              <TableCell colSpan={4} align="center" className={styles.empty}>
                {t.empty}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </Card>
  );
};

const Reminders = () => {
  const styles = useStyles();
  const t = useDemoTexts();
  const { showToast } = useToastController();
  const [enabled, setEnabled] = useState(true);
  const [email, setEmail] = useState('billing@');
  const error = /^\S+@\S+\.\S+$/.test(email) ? undefined : t.replyToError;

  const save = (event: SyntheticEvent) => {
    event.preventDefault();
    if (error) {
      showToast({ id: 'save', intent: 'error', title: t.check });
      return;
    }
    const id = showToast({
      id: 'save',
      title: t.saving,
      icon: <Spinner size="small" />,
      timeout: 0,
    });
    setTimeout(() => showToast({ id, intent: 'success', title: t.saved }), 1200);
  };
  return (
    <Card as="section">
      <CardHeader header={{ as: 'h3', children: t.reminders }} description={t.remindersFor} />
      <form noValidate onSubmit={save} className={styles.fields}>
        <Switch
          className={styles.switch}
          label={t.automatic}
          labelPosition="before"
          checked={enabled}
          onChange={(_, data) => setEnabled(data.checked)}
        />
        <Field label={t.first}>
          <Select disabled={!enabled} defaultValue="7">
            <option value="3">{t.after3}</option>
            <option value="7">{t.after7}</option>
            <option value="14">{t.after14}</option>
          </Select>
        </Field>
        <Field label={t.replyTo} required validationMessage={error}>
          <Input type="email" value={email} onChange={(_, data) => setEmail(data.value)} />
        </Field>
        <Checkbox label={t.copyToMe} defaultChecked />
        <CardFooter>
          <Button type="submit" appearance="primary">
            {t.save}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
};

const Content = () => {
  const styles = useStyles();
  return (
    <div className={styles.root}>
      <div className={styles.settings}>
        <SettingButtons name="scheme" />
        <SettingButtons name="brand" />
        <SettingButtons name="density" />
      </div>
      <div className={styles.cards}>
        <Invoices />
        <Reminders />
      </div>
    </div>
  );
};

/** A small app that works, made only with components of the library. */
export const Demo = ({ locale }: { locale: Locale }) => (
  <SiteProvider>
    <LocaleContext.Provider value={locale}>
      <ToastProvider
        label={texts[locale].demo.notifications}
        dismissLabel={texts[locale].demo.dismiss}
      >
        <Content />
      </ToastProvider>
    </LocaleContext.Provider>
  </SiteProvider>
);
