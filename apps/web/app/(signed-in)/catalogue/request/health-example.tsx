'use client';
import { healthResponseSchema } from '@app/contracts';
import { request } from '../../../../src/api';
import { PageData } from '../../../../src/page-data';

const load = () => request('/health', { response: healthResponseSchema });

export function HealthExample() {
  return <PageData load={load}>{({ status }) => <p>The API answered: {status}</p>}</PageData>;
}
