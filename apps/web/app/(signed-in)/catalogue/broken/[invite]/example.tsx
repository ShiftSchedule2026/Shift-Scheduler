'use client';
import { Button, Field, TextField } from '@app/ui';
import { useState } from 'react';

/** A form whose component throws when it is saved, with what was typed in the message. */
export function BreaksOnPurpose() {
  const [note, setNote] = useState('');
  const [saved, setSaved] = useState(false);
  if (saved) throw new TypeError(`Could not save "${note}"`);
  return (
    <form
      className="flex max-w-(--size-layout-form-max) flex-col gap-(--space-gap-form)"
      onSubmit={(event) => {
        event.preventDefault();
        setSaved(true);
      }}
    >
      <Field.Root name="note">
        <Field.Label>Note</Field.Label>
        <TextField.Root value={note} onValueChange={setNote}>
          <TextField.Input />
        </TextField.Root>
      </Field.Root>
      <Button type="submit">Save and break</Button>
    </form>
  );
}
