'use client';
// Example content for the component catalogue (R0-17), not product text: these words never reach a
// customer. People and sites are the seed ones from docs/TESTING.md or invented.
import {
  ActionSheet,
  AlertDialog,
  Banner,
  Button,
  Checkbox,
  CheckboxGroup,
  CoverageStrip,
  Dialog,
  EmptyState,
  Field,
  Fieldset,
  Icon,
  ListRow,
  PageHeader,
  PositionTag,
  Radio,
  RadioGroup,
  Select,
  ShiftChip,
  Skeleton,
  SkeletonListRow,
  StatusBadge,
  TextField,
  Toaster,
  toast,
  Tooltip,
} from '@app/ui';
import { type ReactNode, useState } from 'react';

const longPosition = 'Senior residential care worker';
const longPerson = 'Aleksandra Brzęczyszczykiewicz';

const positions = [
  { value: 'door', label: 'Door supervisor' },
  { value: 'spa', label: 'Spa' },
  { value: 'care', label: longPosition },
];

function Section({ name, children }: { name: string; children: ReactNode }) {
  return (
    <section
      aria-labelledby={`section-${name}`}
      data-section={name}
      className="flex flex-col gap-(--space-gap-group) rounded-card bg-surface-raised p-(--space-inset-card) shadow-raised"
    >
      <h2 id={`section-${name}`} className="type-heading-sm-semibold">
        {name}
      </h2>
      {children}
    </section>
  );
}

const row = 'flex flex-wrap items-start gap-(--space-gap-close)';
const stack = 'flex max-w-(--size-layout-form-max) flex-col gap-(--space-gap-form)';
const chips =
  'grid gap-(--space-gap-close) [grid-template-columns:repeat(auto-fill,var(--size-schedule-day-column-min))]';

function Buttons() {
  return (
    <Section name="Button">
      <div className={row}>
        <Button variant="primary">Publish 12 Duties</Button>
        <Button>
          <Icon name="add" />
          Add duty
        </Button>
        <Button variant="quiet">Discard changes</Button>
        <Button variant="danger">Delete 3 Duties</Button>
        <Button size="small">
          <Icon name="refresh" />
          Try again
        </Button>
      </div>
      <div className={row}>
        <Button variant="primary" busy>
          Publishing 12 Duties
        </Button>
        <Button variant="primary" disabled disabledReason="You're offline">
          Save as draft
        </Button>
        <Button disabled>Copy week</Button>
        <Button variant="quiet" disabled>
          Undo
        </Button>
      </div>
    </Section>
  );
}

function Fields() {
  return (
    <Section name="Form field">
      <form className={stack} onSubmit={(event) => event.preventDefault()}>
        <Field.Root name="site">
          <Field.Label>Site name</Field.Label>
          <TextField.Root defaultValue="Harbour Gate">
            <TextField.Input />
          </TextField.Root>
          <Field.Description>Officers see this on their Duties</Field.Description>
        </Field.Root>
        <Field.Root name="find">
          <Field.Label optional="(optional)">Find an officer</Field.Label>
          <TextField.Root>
            <TextField.Start>
              <Icon name="search" />
            </TextField.Start>
            <TextField.Input placeholder="Name or email" />
          </TextField.Root>
        </Field.Root>
        <Field.Root name="email" invalid>
          <Field.Label>Email address</Field.Label>
          <TextField.Root defaultValue="ana.harbourgate.example">
            <TextField.Input type="email" />
          </TextField.Root>
          <Field.Description>We send the invite here</Field.Description>
          <Field.Error>
            Enter an email address with an @, such as ana@harbourgate.example
          </Field.Error>
        </Field.Root>
        <Field.Root name="break" warning>
          <Field.Label>Unpaid break</Field.Label>
          <TextField.Root defaultValue="90">
            <TextField.Input inputMode="numeric" />
            <TextField.End>min</TextField.End>
          </TextField.Root>
          <Field.Warning>Longer than the 60 min your other sites use</Field.Warning>
        </Field.Root>
        <Field.Root name="code">
          <Field.Label>Company code</Field.Label>
          <TextField.Root readOnly defaultValue="K7QX3M">
            <TextField.Input />
          </TextField.Root>
        </Field.Root>
        <Field.Root name="phone" disabled>
          <Field.Label>Mobile number</Field.Label>
          <TextField.Root disabled defaultValue="+353 1 555 0100">
            <TextField.Input />
          </TextField.Root>
          <Field.Description>Only the officer can change this</Field.Description>
        </Field.Root>
        <Field.Root name="position">
          <Field.Label>Position</Field.Label>
          <Select.Root items={positions}>
            <Select.Trigger placeholder="Choose position" />
            <Select.Popup>
              <Select.Item value="door">Door supervisor</Select.Item>
              <Select.Item value="spa" warning="40 h this week, over by 4 h">
                Spa
              </Select.Item>
              <Select.Item value="care">{longPosition}</Select.Item>
              <Select.Item value="cctv" disabledReason="Licence expired 10 May">
                CCTV operator
              </Select.Item>
            </Select.Popup>
          </Select.Root>
        </Field.Root>
        <Field.Root name="cover" invalid>
          <Field.Label>Cover position</Field.Label>
          <Select.Root items={positions}>
            <Select.Trigger placeholder="Choose position" />
            <Select.Popup>
              <Select.Item value="door">Door supervisor</Select.Item>
            </Select.Popup>
          </Select.Root>
          <Field.Error>Choose a position</Field.Error>
        </Field.Root>
        <Field.Root name="notify">
          <Fieldset.Root>
            <Fieldset.Legend>Tell officers by</Fieldset.Legend>
            <CheckboxGroup defaultValue={['email']}>
              <Checkbox value="email" description="Free, and arrives in a minute or two">
                Email
              </Checkbox>
              <Checkbox value="text">Text message</Checkbox>
              <Checkbox value="push" disabled>
                Push notification
              </Checkbox>
            </CheckboxGroup>
          </Fieldset.Root>
        </Field.Root>
        <Checkbox indeterminate>All 12 changes</Checkbox>
        <Field.Root name="unqualified">
          <Fieldset.Root>
            <Fieldset.Legend>If someone doesn’t hold the position</Fieldset.Legend>
            <RadioGroup defaultValue="block">
              <Radio value="block" description="They can’t be assigned">
                Block
              </Radio>
              <Radio value="reason" description="The manager must say why, and it’s logged">
                Allow with a reason
              </Radio>
            </RadioGroup>
          </Fieldset.Root>
        </Field.Root>
        <Button variant="primary" type="submit" className="self-start">
          Save site
        </Button>
      </form>
    </Section>
  );
}

function Messages() {
  const [closed, setClosed] = useState(false);
  return (
    <>
      <Section name="Banner">
        {closed ? null : (
          <Banner.Root
            variant="success"
            onClose={() => setClosed(true)}
            closeLabel="Close: 214 Duties imported"
          >
            <Banner.Text>
              <Banner.Title>214 Duties imported</Banner.Title>
            </Banner.Text>
          </Banner.Root>
        )}
        <Banner.Root variant="info">
          <Banner.Text>
            <Banner.Title>Clocks go back on Sunday 25 October</Banner.Title>
            <Banner.Description>Night duties that night are an hour longer.</Banner.Description>
          </Banner.Text>
        </Banner.Root>
        <Banner.Root variant="warning">
          <Banner.Text>
            <Banner.Title>3 Officers have licences that expire before their next duty</Banner.Title>
          </Banner.Text>
          <Banner.Action>
            <Button size="small">See licences</Button>
          </Banner.Action>
        </Banner.Root>
        <Banner.Root variant="danger">
          <Banner.Text>
            <Banner.Title>Nothing was published</Banner.Title>
            <Banner.Description>
              The connection dropped, so your 12 changes are still drafts.
            </Banner.Description>
          </Banner.Text>
          <Banner.Action>
            <Button size="small">
              <Icon name="refresh" />
              Try again
            </Button>
          </Banner.Action>
        </Banner.Root>
        <Banner.Root variant="offline">
          <Banner.Text>
            <Banner.Title>You’re offline. This schedule was saved at 09:12.</Banner.Title>
          </Banner.Text>
        </Banner.Root>
      </Section>
      <Section name="Badge">
        <div className={row}>
          <StatusBadge>Draft</StatusBadge>
          <StatusBadge variant="info">Invited</StatusBadge>
          <StatusBadge variant="success">Valid</StatusBadge>
          <StatusBadge variant="warning">Expires in 6 days</StatusBadge>
          <StatusBadge variant="danger">Expired 10 May</StatusBadge>
        </div>
      </Section>
      <Section name="Empty state">
        <EmptyState.Root>
          <EmptyState.Icon name="group" />
          <EmptyState.Title level="h3">No officers yet</EmptyState.Title>
          <EmptyState.Description>
            Add people one by one, or import them from a file.
          </EmptyState.Description>
          <EmptyState.Actions>
            <Button variant="primary">Import officers</Button>
          </EmptyState.Actions>
        </EmptyState.Root>
        <EmptyState.Root layout="panel">
          <EmptyState.Title level="h3">No duties match “{longPosition}”</EmptyState.Title>
          <EmptyState.Description>
            Try another position, or clear the filter.
          </EmptyState.Description>
          <EmptyState.Actions>
            <Button>Clear filter</Button>
          </EmptyState.Actions>
        </EmptyState.Root>
        <EmptyState.Root>
          <EmptyState.Icon name="error" tone="failed" />
          <EmptyState.Title level="h3">The list didn’t load</EmptyState.Title>
          <EmptyState.Description>Check your connection, then try again.</EmptyState.Description>
          <EmptyState.Actions>
            <Button>
              <Icon name="refresh" />
              Try again
            </Button>
          </EmptyState.Actions>
        </EmptyState.Root>
      </Section>
    </>
  );
}

function Lists() {
  return (
    <>
      <Section name="List row">
        <ul className="divide-y-(length:--border-width-hairline) divide-border-divider">
          <li>
            <ListRow.Root render={<a href="#duty" />}>
              <ListRow.Body>
                <ListRow.Title>22:00–06:00, next day</ListRow.Title>
                <ListRow.Description>Door supervisor, Harbour Gate</ListRow.Description>
              </ListRow.Body>
              <ListRow.Trail>
                8 h
                <Icon name="chevron_right" />
              </ListRow.Trail>
            </ListRow.Root>
          </li>
          <li>
            <ListRow.Root unreadLabel="Unread">
              <ListRow.Body>
                <ListRow.Title>{longPerson}</ListRow.Title>
                <ListRow.Description>{longPosition}, 37 h 30 min this week</ListRow.Description>
                <ListRow.Meta>
                  <StatusBadge variant="danger">Licence expired 10 May</StatusBadge>
                </ListRow.Meta>
              </ListRow.Body>
            </ListRow.Root>
          </li>
          <li>
            <ListRow.Root selected>
              <ListRow.Lead>
                <Icon name="check" />
              </ListRow.Lead>
              <ListRow.Body>
                <ListRow.Title>07:00–15:00</ListRow.Title>
                <ListRow.Description>
                  <PositionTag hue="orchid">Spa</PositionTag>
                </ListRow.Description>
              </ListRow.Body>
            </ListRow.Root>
          </li>
        </ul>
      </Section>
      <Section name="Skeleton">
        <div aria-busy="true" className={stack}>
          <Skeleton />
          <Skeleton shape="block" />
          <SkeletonListRow />
          <div className={chips}>
            <Skeleton shape="shift" />
          </div>
        </div>
      </Section>
    </>
  );
}

const nextDay = { sign: '+1', label: 'next day' };
const licence = { level: 'blocks', short: 'Licence', full: 'Licence expired' } as const;
const door = { name: 'Door supervisor', hue: 'teal' } as const;
const care = { name: longPosition, hue: 'violet' } as const;
const spa = { name: 'Spa', hue: 'orchid' } as const;
const porter = { name: 'Night porter', hue: 'brown' } as const;

function Schedule() {
  const [selected, setSelected] = useState(true);
  return (
    <>
      <Section name="Shift chip">
        <div className={chips}>
          <ShiftChip time="22:00–06:00" nextDay={nextDay} position={door} stateLabel="published" />
          <ShiftChip
            time="22:00–06:00"
            nextDay={nextDay}
            position={care}
            person={longPerson}
            state="draft"
            stateLabel="draft"
            problem={licence}
          />
          <ShiftChip
            time="07:00–15:00"
            position={spa}
            state="changed"
            stateLabel="changed, not published"
          />
          <ShiftChip
            time="07:00–15:00"
            position={door}
            state="removed"
            stateLabel="will be removed"
          />
          <ShiftChip
            time="23:00–07:00"
            nextDay={nextDay}
            position={porter}
            state="locked"
            stateLabel="locked"
          />
          <ShiftChip
            time="18:00–02:00"
            nextDay={nextDay}
            position={door}
            stateLabel="published"
            selected={selected}
            onClick={() => setSelected(!selected)}
          />
          <ShiftChip
            time="18:00–02:00"
            nextDay={nextDay}
            position={door}
            state="draft"
            stateLabel="draft"
            quantity={{ sign: '×3', label: '3 to fill' }}
          />
          <ShiftChip
            time="09:00–17:00"
            position={door}
            stateLabel="published"
            notesLabel="has notes"
            problem={{ level: 'warns', short: 'Needs review', full: 'Needs review' }}
          />
          <ShiftChip time="10:00–18:00" position={door} stateLabel="published" busy />
        </div>
        <div className="max-w-(--size-dialog-small)">
          <ShiftChip
            time="22:00–06:00"
            nextDay={nextDay}
            position={door}
            stateLabel="published"
            problem={licence}
          />
        </div>
      </Section>
      <Section name="Coverage strip">
        <div className={chips}>
          <CoverageStrip
            state="covered"
            windows={[{ id: '00:00', minutes: 1440, share: 1, state: 'covered' }]}
          >
            Covered
          </CoverageStrip>
          <CoverageStrip
            state="short"
            detail="Door supervisor, 18:00 to 02:00, 1 of 2"
            windows={[
              { id: '08:00', minutes: 600, share: 1, state: 'covered' },
              { id: '18:00', minutes: 480, share: 0.5, state: 'short' },
            ]}
          >
            Short
          </CoverageStrip>
          <CoverageStrip
            state="critical"
            detail="Door supervisor, 18:00 to 02:00, 1 of 4"
            windows={[
              { id: '08:00', minutes: 600, share: 1, state: 'covered' },
              { id: '18:00', minutes: 480, share: 0.25, state: 'critical' },
            ]}
          >
            Critical
          </CoverageStrip>
          <CoverageStrip
            state="notMeasured"
            windows={[{ id: '00:00', minutes: 1440, share: 0, state: 'notMeasured' }]}
          >
            Not measured
          </CoverageStrip>
          <CoverageStrip
            state="notScheduled"
            windows={[{ id: '00:00', minutes: 1440, share: 0, state: 'notScheduled' }]}
          >
            Not scheduled yet
          </CoverageStrip>
        </div>
      </Section>
    </>
  );
}

function Overlays() {
  return (
    <Section name="Dialog, action sheet and toast">
      <div className={row}>
        <Dialog.Root>
          <Dialog.Trigger render={<Button />}>Open dialog</Dialog.Trigger>
          <Dialog.Popup closeLabel="Close: Add a site">
            <Dialog.Title>Add a site</Dialog.Title>
            <Dialog.Body>
              <Dialog.Description>Officers see the name on their Duties.</Dialog.Description>
              <Field.Root name="new-site">
                <Field.Label>Site name</Field.Label>
                <TextField.Root>
                  <TextField.Input />
                </TextField.Root>
              </Field.Root>
            </Dialog.Body>
            <Dialog.Actions>
              <Dialog.Close render={<Button variant="quiet" />}>Cancel</Dialog.Close>
              <Dialog.Close render={<Button variant="primary" />}>Add site</Dialog.Close>
            </Dialog.Actions>
          </Dialog.Popup>
        </Dialog.Root>
        <AlertDialog.Root>
          <AlertDialog.Trigger render={<Button />}>Open danger dialog</AlertDialog.Trigger>
          <AlertDialog.Popup size="small">
            <AlertDialog.Title>Delete 3 Duties?</AlertDialog.Title>
            <AlertDialog.Body>
              <AlertDialog.Description>
                They’re drafts, so no one has been told. You can undo this.
              </AlertDialog.Description>
            </AlertDialog.Body>
            <AlertDialog.Actions>
              <AlertDialog.Close render={<Button />}>Keep them</AlertDialog.Close>
              <AlertDialog.Close render={<Button variant="danger" />}>
                Delete 3 Duties
              </AlertDialog.Close>
            </AlertDialog.Actions>
          </AlertDialog.Popup>
        </AlertDialog.Root>
        <ActionSheet.Root>
          <ActionSheet.Trigger render={<Button />}>Open action sheet</ActionSheet.Trigger>
          <ActionSheet.Popup
            title="Door supervisor, 22:00–06:00"
            description="Mon 14 Dec, Harbour Gate"
            cancelLabel="Cancel"
          >
            <ActionSheet.Item icon="drive_file_move">Move to…</ActionSheet.Item>
            <ActionSheet.Item icon="content_copy" disabledReason="You’re offline">
              Copy
            </ActionSheet.Item>
            <ActionSheet.Item icon="delete" variant="danger">
              Delete
            </ActionSheet.Item>
          </ActionSheet.Popup>
        </ActionSheet.Root>
        <Button
          onClick={() =>
            toast.success('Duty moved to Tue 15 Dec.', {
              action: { label: 'Undo', onClick: () => toast.success('Undone') },
            })
          }
        >
          Show toast
        </Button>
        <Button onClick={() => toast.error('That didn’t save. The duty is back where it was.')}>
          Show failed toast
        </Button>
      </div>
    </Section>
  );
}

function Tooltips() {
  return (
    <Section name="Tooltip">
      <div className={row}>
        <Tooltip label="Next week">
          <Button>Next week</Button>
        </Tooltip>
        <Tooltip label={longPosition}>
          <Button>{longPosition}</Button>
        </Tooltip>
      </div>
    </Section>
  );
}

export function Catalogue() {
  return (
    <>
      <main>
        <PageHeader
          title="Component catalogue"
          actions={
            <>
              <Button>Copy week</Button>
              <Button variant="primary">Publish</Button>
            </>
          }
        />
        <div className="flex max-w-(--size-layout-page-max) flex-col gap-(--space-gap-section) p-(--space-inset-page)">
          <Buttons />
          <Fields />
          <Messages />
          <Lists />
          <Schedule />
          <Overlays />
          <Tooltips />
        </div>
      </main>
      <Toaster label="Notifications" closeLabel="Close notification" />
    </>
  );
}
