'use client';
import { AppShellContent, EmptyState } from '@app/ui';
import { ErrorState, Loading, NoPermission, NotFound } from '../../../../../src/states';
import type { examples } from './names';

const retry = () => undefined;
const states: Record<(typeof examples)[number], () => React.ReactNode> = {
  loading: () => (
    <div aria-busy="true">
      <Loading />
    </div>
  ),
  empty: () => (
    <EmptyState.Root>
      <EmptyState.Icon name="group" />
      <EmptyState.Title>No sites yet</EmptyState.Title>
      <EmptyState.Description>An admin adds sites. You’ll see yours here.</EmptyState.Description>
    </EmptyState.Root>
  ),
  error: () => <ErrorState retry={retry} />,
  'error-with-reference': () => (
    <ErrorState retry={retry} reference="req_3f9c1a7e5b2d48c6a0e1f7b94d5c2a68" />
  ),
  offline: () => <ErrorState retry={retry} offline />,
  'no-permission': () => <NoPermission />,
  'not-found': () => <NotFound />,
};

export function Example({ name }: { name: (typeof examples)[number] }) {
  return <AppShellContent>{states[name]()}</AppShellContent>;
}
