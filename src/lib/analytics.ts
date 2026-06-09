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

// Defense-in-depth privacy wall (spec §8): never let a health/location/PII-named
// prop reach analytics. We tokenize the key (splitting camelCase and separators)
// and block it if ANY token is sensitive — robust against `total_steps`,
// `userLocation`, `latitude`, `heart_rate`, `bmi`, while allowing lookalikes like
// `platform`/`template`/`username`. Exact-token matching avoids substring traps.
const SENSITIVE_TOKENS = new Set([
  'step',
  'steps',
  'calorie',
  'calories',
  'kcal',
  'health',
  'heart',
  'heartrate',
  'bpm',
  'weight',
  'bmi',
  'bodyfat',
  'lat',
  'latitude',
  'lng',
  'lon',
  'longitude',
  'geo',
  'gps',
  'location',
  'coord',
  'coords',
  'coordinate',
  'coordinates',
  'address',
  'dob',
  'birth',
  'birthday',
  'bday',
  'email',
  'phone',
  'name',
  'ssn',
]);

export function tokenizeKey(key: string): string[] {
  return key
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2') // split camelCase boundaries
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

export function isSensitiveKey(key: string): boolean {
  return tokenizeKey(key).some((token) => SENSITIVE_TOKENS.has(token));
}

export function isAllowedEvent(event: string): event is AllowedEvent {
  return (ALLOWED_EVENTS as readonly string[]).includes(event);
}

export function sanitizeProps(props?: Record<string, unknown>): Record<string, unknown> {
  if (!props) return {};
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(props)) {
    if (isSensitiveKey(k)) continue;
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
