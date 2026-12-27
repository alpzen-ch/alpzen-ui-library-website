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
import { useState } from 'react';
import type { SyntheticEvent } from 'react';
import { setSetting, settings, useSetting } from '../lib/settings';
import type { Settings } from '../lib/settings';
import { SiteProvider } from '../lib/SiteProvider';
import { Icon } from './Icon';

interface Invoice {
  id: number;
  customer: string;
  status: 'Paid' | 'Pending' | 'Overdue';
  amount: number;
}

const initialInvoices: Invoice[] = [
  { id: 1, customer: 'Nordwand AG', status: 'Paid', amount: 4200 },
  { id: 2, customer: 'Seeblick GmbH', status: 'Pending', amount: 1150 },
  { id: 3, customer: 'Gipfel Studio', status: 'Overdue', amount: 890 },
];

const statusColor = { Paid: 'success', Pending: 'warning', Overdue: 'danger' } as const;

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
  // Lets the body of the dialog take the whole width.
  dialogForm: { display: 'contents' },
  switch: { width: '100%', justifyContent: 'space-between' },
});

const settingLabels = { scheme: 'Theme', brand: 'Brand', density: 'Density' };

const SettingButtons = <Name extends keyof Settings>({ name }: { name: Name }) => {
  const styles = useStyles();
  const current = useSetting(name);
  const options: readonly Settings[Name][] = settings[name];
  return (
    <div role="group" aria-label={settingLabels[name]} className={styles.setting}>
      <span className={styles.settingLabel} aria-hidden>
        {settingLabels[name]}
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
          {value[0]!.toUpperCase() + value.slice(1)}
        </Button>
      ))}
    </div>
  );
};

const NewInvoice = ({ onCreate }: { onCreate: (customer: string, amount: number) => void }) => {
  const styles = useStyles();
  const [open, setOpen] = useState(false);
  const [customer, setCustomer] = useState('');
  const [amount, setAmount] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const customerError = submitted && !customer.trim() ? 'Enter a customer' : undefined;
  const amountError = submitted && !(Number(amount) > 0) ? 'Enter an amount above 0' : undefined;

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
          New invoice
        </Button>
      </DialogTrigger>
      <DialogSurface>
        <form noValidate onSubmit={submit} className={styles.dialogForm}>
          <DialogBody>
            <DialogTitle
              action={
                <DialogTrigger>
                  <Button appearance="subtle" aria-label="Close" icon={<Icon name="close" />} />
                </DialogTrigger>
              }
            >
              New invoice
            </DialogTitle>
            <DialogContent className={styles.fields}>
              <Field label="Customer" required validationMessage={customerError}>
                <Input value={customer} onChange={(_, data) => setCustomer(data.value)} />
              </Field>
              <Field label="Amount" required validationMessage={amountError}>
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
                <Button appearance="subtle">Cancel</Button>
              </DialogTrigger>
              <Button type="submit" appearance="primary">
                Create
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
  const { showToast } = useToastController();
  const [invoices, setInvoices] = useState(initialInvoices);

  const update = (id: number, change: Partial<Invoice>) =>
    setInvoices((all) => all.map((one) => (one.id === id ? { ...one, ...change } : one)));

  const remove = (invoice: Invoice) => {
    setInvoices((all) => all.filter(({ id }) => id !== invoice.id));
    showToast({
      title: 'Invoice deleted',
      body: invoice.customer,
      action: (
        <Button
          size="small"
          onClick={() => setInvoices((all) => [...all, invoice].sort((a, b) => a.id - b.id))}
        >
          Undo
        </Button>
      ),
    });
  };

  return (
    <Card as="section">
      <CardHeader
        header={{ as: 'h3', children: 'Invoices' }}
        description="Sample data"
        action={
          <NewInvoice
            onCreate={(customer, amount) => {
              setInvoices((all) => [
                ...all,
                { id: Date.now(), customer, amount, status: 'Pending' },
              ]);
              showToast({ intent: 'success', title: 'Invoice created', body: customer });
            }}
          />
        }
      />
      <Table aria-label="Invoices">
        <TableHeader>
          <TableRow>
            <TableHeaderCell>Customer</TableHeaderCell>
            <TableHeaderCell>Status</TableHeaderCell>
            <TableHeaderCell align="end" className={styles.narrow}>
              Amount
            </TableHeaderCell>
            <TableHeaderCell>
              <span className="visually-hidden">Actions</span>
            </TableHeaderCell>
          </TableRow>
        </TableHeader>
        <TableBody>
          {invoices.map((invoice) => (
            <TableRow key={invoice.id}>
              <TableCell>{invoice.customer}</TableCell>
              <TableCell>
                <Badge color={statusColor[invoice.status]}>{invoice.status}</Badge>
              </TableCell>
              <TableCell align="end" className={styles.narrow}>
                CHF {invoice.amount.toLocaleString('en')}
              </TableCell>
              <TableCell align="end">
                <Menu positioning="below-end">
                  <MenuTrigger>
                    <Tooltip content={`Actions for ${invoice.customer}`} relationship="label">
                      <Button size="small" appearance="subtle" icon={<Icon name="more" />} />
                    </Tooltip>
                  </MenuTrigger>
                  <MenuPopover>
                    <MenuItem
                      icon={<Icon name="check" />}
                      disabled={invoice.status === 'Paid'}
                      onClick={() => {
                        update(invoice.id, { status: 'Paid' });
                        showToast({ intent: 'success', title: 'Marked as paid' });
                      }}
                    >
                      Mark as paid
                    </MenuItem>
                    <MenuItem
                      icon={<Icon name="mail" />}
                      disabled={invoice.status === 'Paid'}
                      onClick={() => showToast({ title: 'Reminder sent', body: invoice.customer })}
                    >
                      Send reminder
                    </MenuItem>
                    <MenuDivider />
                    <MenuItem
                      color="danger"
                      icon={<Icon name="delete" />}
                      onClick={() => remove(invoice)}
                    >
                      Delete
                    </MenuItem>
                  </MenuPopover>
                </Menu>
              </TableCell>
            </TableRow>
          ))}
          {invoices.length === 0 && (
            <TableRow>
              <TableCell colSpan={4} align="center" className={styles.empty}>
                No invoices yet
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
  const { showToast } = useToastController();
  const [enabled, setEnabled] = useState(true);
  const [email, setEmail] = useState('billing@');
  const error = /^\S+@\S+\.\S+$/.test(email)
    ? undefined
    : 'Enter an address such as name@example.com';

  const save = (event: SyntheticEvent) => {
    event.preventDefault();
    if (error) {
      showToast({ id: 'save', intent: 'error', title: 'Check the marked field' });
      return;
    }
    const id = showToast({
      id: 'save',
      title: 'Saving',
      icon: <Spinner size="small" />,
      timeout: 0,
    });
    setTimeout(() => showToast({ id, intent: 'success', title: 'Reminders saved' }), 1200);
  };
  return (
    <Card as="section">
      <CardHeader header={{ as: 'h3', children: 'Reminders' }} description="For overdue invoices" />
      <form noValidate onSubmit={save} className={styles.fields}>
        <Switch
          className={styles.switch}
          label="Send automatically"
          labelPosition="before"
          checked={enabled}
          onChange={(_, data) => setEnabled(data.checked)}
        />
        <Field label="First reminder">
          <Select disabled={!enabled} defaultValue="7">
            <option value="3">After 3 days</option>
            <option value="7">After 7 days</option>
            <option value="14">After 14 days</option>
          </Select>
        </Field>
        <Field label="Reply to" required validationMessage={error}>
          <Input type="email" value={email} onChange={(_, data) => setEmail(data.value)} />
        </Field>
        <Checkbox label="Send me a copy" defaultChecked />
        <CardFooter>
          <Button type="submit" appearance="primary">
            Save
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
export const Demo = () => (
  <SiteProvider>
    <ToastProvider>
      <Content />
    </ToastProvider>
  </SiteProvider>
);
