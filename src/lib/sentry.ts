import type { ErrorEvent, EventHint } from '@sentry/core';
import * as Sentry from '@sentry/react-native';

import { requireEnv } from './env';

export type SentryEvent = {
  message?: string;
  request?: { data?: unknown; cookies?: unknown; headers?: unknown };
  user?: { id?: string; email?: string; ip_address?: string; [k: string]: unknown };
};

export function scrubEvent(event: SentryEvent): SentryEvent {
  const e: SentryEvent = { ...event };
  if (e.request) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { data: _data, cookies: _cookies, headers: _headers, ...rest } = e.request;
    e.request = rest;
  }
  if (e.user) {
    e.user = { id: e.user.id };
  }
  return e;
}

export function initSentry(): void {
  Sentry.init({
    dsn: requireEnv('EXPO_PUBLIC_SENTRY_DSN'),
    sendDefaultPii: false,
    beforeSend: (event: ErrorEvent, _hint: EventHint): ErrorEvent | null =>
      scrubEvent(event as SentryEvent) as ErrorEvent,
  });
}
