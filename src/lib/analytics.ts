import type { PostHogEventProperties } from '@posthog/core';
import PostHog from 'posthog-react-native';

import { requireEnv } from './env';

export const ALLOWED_EVENTS = [
  'app_opened',
  'onboarding_step_completed',
  'onboarding_completed',
  'gym_selected',
  'checked_in',
  'directory_viewed',
  'connect_sent',
  'connect_accepted',
  'connect_declined',
  'message_sent',
  'board_post_created',
  'board_reply_sent',
  'paywall_viewed',
] as const;

export type AllowedEvent = (typeof ALLOWED_EVENTS)[number];

// Separator-aware: blocks real sensitive keys (`total_steps`, `lat`, `email`,
// `display_name`) without eating lookalikes (`platform`, `template`, `username`).
const BLOCKED_PROP_KEY =
  /(^|[^a-z])(steps?|calorie|kcal|health|lat|lng|lon|location|coord|address|dob|birth|email|phone|name)([^a-z]|$)/i;

export function isAllowedEvent(event: string): event is AllowedEvent {
  return (ALLOWED_EVENTS as readonly string[]).includes(event);
}

export function sanitizeProps(props?: Record<string, unknown>): Record<string, unknown> {
  if (!props) return {};
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(props)) {
    if (BLOCKED_PROP_KEY.test(k)) continue;
    clean[k] = v;
  }
  return clean;
}

let client: PostHog | null = null;

export function initAnalytics(): void {
  client = new PostHog(requireEnv('EXPO_PUBLIC_POSTHOG_KEY'), {
    host: requireEnv('EXPO_PUBLIC_POSTHOG_HOST'),
  });
}

export function track(event: AllowedEvent, props?: Record<string, unknown>): void {
  if (!isAllowedEvent(event)) return;
  client?.capture(event, sanitizeProps(props) as PostHogEventProperties);
}
