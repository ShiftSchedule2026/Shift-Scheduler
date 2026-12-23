'use client';
import { Button, Field, TextField } from '@app/ui';
import { track } from '@app/vendors/browser';

/** Something to type in and press: only the second button sends an event. */
export function AnalyticsExample() {
  return (
    <form
      className="flex max-w-(--size-layout-form-max) flex-col gap-(--space-gap-form)"
      onSubmit={(event) => event.preventDefault()}
    >
      <Field.Root name="find">
        <Field.Label>Find an officer</Field.Label>
        <TextField.Root>
          <TextField.Input />
        </TextField.Root>
      </Field.Root>
      <Button type="submit">Search</Button>
      <Button onClick={() => track('shift_worked', { clockedIn: true })}>Send an event</Button>
    </form>
  );
}
