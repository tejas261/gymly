# Gymly Phase 0 — Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stand up a running React Native + Expo app shell with the cross-cutting foundation every later feature depends on — 5-tab navigation, a design system, Supabase wired up, the privacy "analytics wall," Sentry redaction, an RLS test harness, CI, an EAS dev build, and a health-integration spike.

**Architecture:** Expo (dev-client, not Expo Go — native modules come later) + TypeScript. Supabase (Postgres + Auth + RLS) is the backend; migrations live in-repo and are tested with pgTAP. Cross-cutting vendor access (Supabase, analytics, Sentry) goes through thin, single-responsibility wrapper modules so vendors stay swappable and privacy rules are enforced in one place. Pure logic (allowlist filtering, scrubbers, env guards) is extracted into testable functions; UI is thin.

**Tech Stack:** Expo SDK (latest, pinned at init) · TypeScript (strict) · React Navigation (bottom tabs) · Supabase (`@supabase/supabase-js`, Supabase CLI, pgTAP) · PostHog (`posthog-react-native`) · Sentry (`@sentry/react-native`) · Jest (`jest-expo`) + `@testing-library/react-native` · GitHub Actions · EAS Build.

**Reference spec:** `docs/superpowers/specs/2026-06-09-gymly-mvp-design.md` (esp. §0 decisions, §8 privacy, §9 architecture, §14 testing).

---

## File Structure (created by this plan)

```
gymly/
  app.config.ts                 # Expo config (env-driven)
  eas.json                      # EAS build profiles
  package.json / tsconfig.json / .eslintrc / .prettierrc / babel.config.js
  jest.config.js / jest.setup.ts
  .env.example
  .github/workflows/ci.yml
  src/
    lib/
      env.ts                    # required-env guard (tested)
      supabase.ts               # Supabase client wrapper
      analytics.ts              # PostHog wrapper + event allowlist + prop scrubber (tested)
      analytics.test.ts
      sentry.ts                 # Sentry init + beforeSend PII/health scrubber (tested)
      sentry.test.ts
      env.test.ts
    theme/
      tokens.ts                 # colors, spacing, radii, typography
      index.ts
    components/
      Text.tsx  Text.test.tsx
      Button.tsx Button.test.tsx
      Screen.tsx
    navigation/
      RootTabs.tsx RootTabs.test.tsx
    screens/
      HomeScreen.tsx PartnersScreen.tsx TrainScreen.tsx EatScreen.tsx ProfileScreen.tsx
    App.tsx
  supabase/
    config.toml                 # from `supabase init`
    migrations/0001_init.sql    # profiles + RLS skeleton
    tests/profiles_rls.test.sql # pgTAP RLS test
  docs/
    legal/terms-of-service.md  legal/privacy-policy.md  legal/community-guidelines.md
    superpowers/spikes/health-integration-spike.md
```

---

## Task 0: Prerequisites (one-time, manual)

**Files:** none (environment setup).

- [ ] **Step 1: Confirm toolchain**

Run:
```bash
node --version    # expect v20+ (LTS)
npm --version
git --version
```
Expected: all print versions. If Node < 20, install Node 20 LTS first.

- [ ] **Step 2: Install global CLIs**

Run:
```bash
npm install -g eas-cli
brew install supabase/tap/supabase   # Supabase CLI (macOS)
supabase --version
eas --version
```
Expected: both print versions.

- [ ] **Step 3: Confirm Docker is running** (Supabase local stack needs it)

Run:
```bash
docker info >/dev/null 2>&1 && echo "docker ok" || echo "start Docker Desktop"
```
Expected: `docker ok`. If not, start Docker Desktop and re-run.

---

## Task 1: Initialize the Expo app

**Files:**
- Create: project files via `create-expo-app` (into the existing `/Users/tejasm/gymly`)

- [ ] **Step 1: Scaffold into a temp dir, then move in** (the repo dir already exists with `docs/`)

Run:
```bash
cd /Users/tejasm
npx create-expo-app@latest gymly-tmp --template blank-typescript
rsync -a --exclude .git gymly-tmp/ gymly/
rm -rf gymly-tmp
cd /Users/tejasm/gymly
```
Expected: `gymly/` now contains `App.tsx`, `package.json`, `app.json`, `tsconfig.json`, `node_modules/`, alongside the existing `docs/`.

- [ ] **Step 2: Pin and record the Expo SDK version**

Run:
```bash
node -e "console.log('expo', require('./package.json').dependencies.expo)"
```
Expected: prints the installed Expo version (e.g., `expo ~5x.x.x`). Record this exact version in the commit message — all later native-module choices target it.

- [ ] **Step 3: Smoke-run the app**

Run:
```bash
npx expo start --no-dev --max-workers 1 &
sleep 8 && kill %1
```
Expected: Metro bundler boots without config errors (then we kill it). If it errors, fix before continuing.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "chore: scaffold Expo + TypeScript app (Expo SDK <version>)"
```

---

## Task 2: Test harness + lint/format + strict TS

**Files:**
- Create: `jest.config.js`, `jest.setup.ts`, `.eslintrc.js`, `.prettierrc`
- Modify: `tsconfig.json`, `package.json` (scripts + devDeps)

- [ ] **Step 1: Install dev dependencies**

Run:
```bash
npx expo install jest-expo
npm i -D jest @types/jest @testing-library/react-native @testing-library/jest-native \
  eslint prettier eslint-config-universe typescript
```
Expected: installs succeed.

- [ ] **Step 2: Add `jest.config.js`**

```js
module.exports = {
  preset: 'jest-expo',
  setupFilesAfterEnv: ['@testing-library/jest-native/extend-expect', '<rootDir>/jest.setup.ts'],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|expo(nent)?|@expo(nent)?/.*|@react-navigation/.*|posthog-react-native|@sentry/.*))',
  ],
  collectCoverageFrom: ['src/**/*.{ts,tsx}', '!src/**/*.test.{ts,tsx}'],
};
```

- [ ] **Step 3: Add `jest.setup.ts`** (empty placeholder for future global mocks)

```ts
// Global test setup. Add module mocks here as features need them.
export {};
```

- [ ] **Step 4: Set TypeScript to strict** — edit `tsconfig.json`

```json
{
  "extends": "expo/tsconfig.base",
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "baseUrl": ".",
    "paths": { "@/*": ["src/*"] }
  },
  "include": ["**/*.ts", "**/*.tsx"]
}
```

- [ ] **Step 5: Add `.eslintrc.js` and `.prettierrc`**

`.eslintrc.js`:
```js
module.exports = { extends: ['universe/native'], ignorePatterns: ['node_modules', 'dist'] };
```
`.prettierrc`:
```json
{ "singleQuote": true, "trailingComma": "all", "printWidth": 100 }
```

- [ ] **Step 6: Add scripts to `package.json`**

```json
"scripts": {
  "start": "expo start",
  "test": "jest",
  "test:watch": "jest --watch",
  "lint": "eslint . --ext .ts,.tsx",
  "typecheck": "tsc --noEmit"
}
```

- [ ] **Step 7: Add a smoke test to prove the harness runs** — create `src/lib/smoke.test.ts`

```ts
test('jest harness runs', () => {
  expect(1 + 1).toBe(2);
});
```

- [ ] **Step 8: Run the harness**

Run: `npm test`
Expected: PASS (1 test).

- [ ] **Step 9: Run lint + typecheck**

Run: `npm run lint && npm run typecheck`
Expected: both exit 0 (fix any scaffold lint errors, e.g., add `// eslint-disable` only if truly needed).

- [ ] **Step 10: Commit**

```bash
git add -A && git commit -m "chore: add jest/eslint/prettier + strict TS + path alias"
```

---

## Task 3: Environment-variable guard (TDD)

**Files:**
- Create: `src/lib/env.ts`, `src/lib/env.test.ts`, `.env.example`

- [ ] **Step 1: Write the failing test** — `src/lib/env.test.ts`

```ts
import { requireEnv } from './env';

describe('requireEnv', () => {
  it('returns the value when present', () => {
    expect(requireEnv('KEY', { KEY: 'abc' })).toBe('abc');
  });
  it('throws a descriptive error when missing', () => {
    expect(() => requireEnv('KEY', {})).toThrow('Missing required env var: KEY');
  });
  it('throws when empty string', () => {
    expect(() => requireEnv('KEY', { KEY: '' })).toThrow('Missing required env var: KEY');
  });
});
```

- [ ] **Step 2: Run it to confirm it fails**

Run: `npm test -- env.test`
Expected: FAIL ("Cannot find module './env'").

- [ ] **Step 3: Implement** — `src/lib/env.ts`

```ts
type Source = Record<string, string | undefined>;

export function requireEnv(name: string, source: Source = process.env): string {
  const value = source[name];
  if (value === undefined || value === '') {
    throw new Error(`Missing required env var: ${name}`);
  }
  return value;
}
```

- [ ] **Step 4: Run it to confirm it passes**

Run: `npm test -- env.test`
Expected: PASS (3 tests).

- [ ] **Step 5: Add `.env.example`**

```
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_ANON_KEY=
EXPO_PUBLIC_POSTHOG_KEY=
EXPO_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com
EXPO_PUBLIC_SENTRY_DSN=
```

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "feat: add requireEnv guard + .env.example"
```

---

## Task 4: Analytics wall — event allowlist + prop scrubber (TDD)

This enforces the spec's FTC rule (§8): only allowlisted, non-health/non-location events ever reach analytics.

**Files:**
- Create: `src/lib/analytics.ts`, `src/lib/analytics.test.ts`

- [ ] **Step 1: Write the failing test** — `src/lib/analytics.test.ts`

```ts
import { isAllowedEvent, sanitizeProps, ALLOWED_EVENTS } from './analytics';

describe('isAllowedEvent', () => {
  it('accepts an allowlisted event', () => {
    expect(isAllowedEvent('connect_sent')).toBe(true);
  });
  it('rejects an unknown event', () => {
    expect(isAllowedEvent('health_synced')).toBe(false);
  });
  it('has no health/location names in the allowlist', () => {
    const banned = /step|calorie|kcal|health|lat|lng|location|coord|dob|birth/i;
    expect(ALLOWED_EVENTS.some((e) => banned.test(e))).toBe(false);
  });
});

describe('sanitizeProps', () => {
  it('strips health/location/PII keys', () => {
    const out = sanitizeProps({ gym_id: 'g1', steps: 5000, lat: 1.2, email: 'a@b.c', screen: 'home' });
    expect(out).toEqual({ gym_id: 'g1', screen: 'home' });
  });
  it('returns empty object for undefined input', () => {
    expect(sanitizeProps(undefined)).toEqual({});
  });
});
```

- [ ] **Step 2: Run it to confirm it fails**

Run: `npm test -- analytics.test`
Expected: FAIL ("Cannot find module './analytics'").

- [ ] **Step 3: Implement** — `src/lib/analytics.ts`

```ts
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

const BLOCKED_PROP_KEY = /step|calorie|kcal|health|lat|lng|lon|location|coord|address|dob|birth|email|phone|name/i;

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
  if (!isAllowedEvent(event)) return; // belt-and-suspenders: never send non-allowlisted
  client?.capture(event, sanitizeProps(props));
}
```

- [ ] **Step 4: Install PostHog**

Run: `npx expo install posthog-react-native`
Expected: installs.

- [ ] **Step 5: Run it to confirm it passes**

Run: `npm test -- analytics.test`
Expected: PASS (5 tests).

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "feat: analytics wall (event allowlist + prop scrubber)"
```

---

## Task 5: Sentry init + PII/health scrubber (TDD)

**Files:**
- Create: `src/lib/sentry.ts`, `src/lib/sentry.test.ts`

- [ ] **Step 1: Write the failing test** — `src/lib/sentry.test.ts`

```ts
import { scrubEvent } from './sentry';

describe('scrubEvent', () => {
  it('removes request bodies and cookies', () => {
    const out = scrubEvent({ request: { data: { steps: 5000 }, cookies: 'x' }, message: 'boom' });
    expect(out.request?.data).toBeUndefined();
    expect(out.request?.cookies).toBeUndefined();
    expect(out.message).toBe('boom');
  });
  it('drops user email/ip, keeps id', () => {
    const out = scrubEvent({ user: { id: 'u1', email: 'a@b.c', ip_address: '1.2.3.4' } });
    expect(out.user).toEqual({ id: 'u1' });
  });
  it('passes through when nothing sensitive', () => {
    const out = scrubEvent({ message: 'ok' });
    expect(out).toEqual({ message: 'ok' });
  });
});
```

- [ ] **Step 2: Run it to confirm it fails**

Run: `npm test -- sentry.test`
Expected: FAIL ("Cannot find module './sentry'").

- [ ] **Step 3: Implement** — `src/lib/sentry.ts`

```ts
import * as Sentry from '@sentry/react-native';
import { requireEnv } from './env';

// Minimal shape we touch; Sentry's real type is broader.
export type SentryEvent = {
  message?: string;
  request?: { data?: unknown; cookies?: unknown; headers?: unknown };
  user?: { id?: string; email?: string; ip_address?: string; [k: string]: unknown };
};

export function scrubEvent(event: SentryEvent): SentryEvent {
  const e: SentryEvent = { ...event };
  if (e.request) {
    const { data, cookies, headers, ...rest } = e.request;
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
    beforeSend: (event) => scrubEvent(event as SentryEvent) as Parameters<NonNullable<Sentry.SentryOptions['beforeSend']>>[0],
  });
}
```

- [ ] **Step 4: Install Sentry**

Run: `npx expo install @sentry/react-native`
Expected: installs.

- [ ] **Step 5: Run it to confirm it passes**

Run: `npm test -- sentry.test`
Expected: PASS (3 tests).

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "feat: Sentry init with PII/health scrubber"
```

---

## Task 6: Design system foundation (TDD)

**Files:**
- Create: `src/theme/tokens.ts`, `src/theme/index.ts`, `src/components/Text.tsx`, `src/components/Text.test.tsx`, `src/components/Button.tsx`, `src/components/Button.test.tsx`, `src/components/Screen.tsx`

- [ ] **Step 1: Add tokens** — `src/theme/tokens.ts`

```ts
export const colors = {
  bg: '#ffffff',
  text: '#1c2530',
  textMuted: '#8a93a3',
  primary: '#2f6df6',
  primaryText: '#ffffff',
  surface: '#f3f6fa',
  border: '#e6ebf2',
  danger: '#e0556b',
  success: '#178a5c',
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const;
export const radii = { sm: 8, md: 12, lg: 18, pill: 999 } as const;
export const typography = {
  title: { fontSize: 22, fontWeight: '800' as const },
  heading: { fontSize: 16, fontWeight: '700' as const },
  body: { fontSize: 15, fontWeight: '400' as const },
  caption: { fontSize: 12, fontWeight: '400' as const },
};
```

- [ ] **Step 2: Re-export** — `src/theme/index.ts`

```ts
export * from './tokens';
```

- [ ] **Step 3: Write the failing Text test** — `src/components/Text.test.tsx`

```tsx
import { render } from '@testing-library/react-native';
import { Text } from './Text';

it('renders children with the body variant by default', () => {
  const { getByText } = render(<Text>Hello</Text>);
  expect(getByText('Hello')).toBeTruthy();
});

it('applies the title variant style', () => {
  const { getByText } = render(<Text variant="title">Big</Text>);
  expect(getByText('Big').props.style).toEqual(expect.arrayContaining([expect.objectContaining({ fontSize: 22 })]));
});
```

- [ ] **Step 4: Run it to confirm it fails**

Run: `npm test -- Text.test`
Expected: FAIL ("Cannot find module './Text'").

- [ ] **Step 5: Implement Text** — `src/components/Text.tsx`

```tsx
import { Text as RNText, TextProps as RNTextProps } from 'react-native';
import { colors, typography } from '@/theme';

type Variant = keyof typeof typography;

export type TextProps = RNTextProps & { variant?: Variant; muted?: boolean };

export function Text({ variant = 'body', muted, style, ...rest }: TextProps) {
  return <RNText style={[typography[variant], { color: muted ? colors.textMuted : colors.text }, style]} {...rest} />;
}
```

- [ ] **Step 6: Run it to confirm it passes**

Run: `npm test -- Text.test`
Expected: PASS (2 tests).

- [ ] **Step 7: Write the failing Button test** — `src/components/Button.test.tsx`

```tsx
import { render, fireEvent } from '@testing-library/react-native';
import { Button } from './Button';

it('calls onPress when tapped', () => {
  const onPress = jest.fn();
  const { getByText } = render(<Button title="Go" onPress={onPress} />);
  fireEvent.press(getByText('Go'));
  expect(onPress).toHaveBeenCalledTimes(1);
});

it('does not call onPress when disabled', () => {
  const onPress = jest.fn();
  const { getByText } = render(<Button title="Go" onPress={onPress} disabled />);
  fireEvent.press(getByText('Go'));
  expect(onPress).not.toHaveBeenCalled();
});
```

- [ ] **Step 8: Run it to confirm it fails**

Run: `npm test -- Button.test`
Expected: FAIL ("Cannot find module './Button'").

- [ ] **Step 9: Implement Button** — `src/components/Button.tsx`

```tsx
import { Pressable, ViewStyle } from 'react-native';
import { colors, radii, spacing } from '@/theme';
import { Text } from './Text';

export type ButtonProps = { title: string; onPress: () => void; disabled?: boolean; style?: ViewStyle };

export function Button({ title, onPress, disabled, style }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[
        { backgroundColor: colors.primary, borderRadius: radii.md, paddingVertical: spacing.md, paddingHorizontal: spacing.lg, opacity: disabled ? 0.5 : 1, alignItems: 'center' },
        style,
      ]}
    >
      <Text variant="heading" style={{ color: colors.primaryText }}>
        {title}
      </Text>
    </Pressable>
  );
}
```

- [ ] **Step 10: Run it to confirm it passes**

Run: `npm test -- Button.test`
Expected: PASS (2 tests).

- [ ] **Step 11: Add Screen wrapper** — `src/components/Screen.tsx`

```tsx
import { SafeAreaView, View, ViewStyle } from 'react-native';
import { colors, spacing } from '@/theme';

export function Screen({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[{ flex: 1, padding: spacing.lg }, style]}>{children}</View>
    </SafeAreaView>
  );
}
```

- [ ] **Step 12: Commit**

```bash
git add -A && git commit -m "feat: design system foundation (tokens, Text, Button, Screen)"
```

---

## Task 7: 5-tab navigation + placeholder screens (TDD)

**Files:**
- Create: `src/screens/HomeScreen.tsx`, `PartnersScreen.tsx`, `TrainScreen.tsx`, `EatScreen.tsx`, `ProfileScreen.tsx`, `src/navigation/RootTabs.tsx`, `src/navigation/RootTabs.test.tsx`, `src/App.tsx`
- Modify: `App.tsx` (root) to render `src/App.tsx`

- [ ] **Step 1: Install navigation deps**

Run:
```bash
npx expo install @react-navigation/native @react-navigation/bottom-tabs react-native-screens react-native-safe-area-context
```
Expected: installs.

- [ ] **Step 2: Create the five placeholder screens** (one file each; shown together — create all five)

`src/screens/HomeScreen.tsx`:
```tsx
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
export function HomeScreen() {
  return (
    <Screen>
      <Text variant="title">Home</Text>
    </Screen>
  );
}
```
`src/screens/PartnersScreen.tsx`, `TrainScreen.tsx`, `EatScreen.tsx`, `ProfileScreen.tsx`: identical pattern, replacing the name (`Partners`, `Train`, `Eat`, `Profile`) in both the export and the title text.

- [ ] **Step 3: Write the failing nav test** — `src/navigation/RootTabs.test.tsx`

```tsx
import { render } from '@testing-library/react-native';
import { NavigationContainer } from '@react-navigation/native';
import { RootTabs } from './RootTabs';

it('renders the Home tab content by default', () => {
  const { getByText } = render(
    <NavigationContainer>
      <RootTabs />
    </NavigationContainer>,
  );
  expect(getByText('Home')).toBeTruthy();
});

it('registers all five tabs', () => {
  const { getByText } = render(
    <NavigationContainer>
      <RootTabs />
    </NavigationContainer>,
  );
  ['Home', 'Partners', 'Train', 'Eat', 'Profile'].forEach((label) => {
    expect(getByText(label)).toBeTruthy();
  });
});
```

- [ ] **Step 4: Run it to confirm it fails**

Run: `npm test -- RootTabs.test`
Expected: FAIL ("Cannot find module './RootTabs'").

- [ ] **Step 5: Implement RootTabs** — `src/navigation/RootTabs.tsx`

```tsx
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { HomeScreen } from '@/screens/HomeScreen';
import { PartnersScreen } from '@/screens/PartnersScreen';
import { TrainScreen } from '@/screens/TrainScreen';
import { EatScreen } from '@/screens/EatScreen';
import { ProfileScreen } from '@/screens/ProfileScreen';
import { colors } from '@/theme';

const Tab = createBottomTabNavigator();

export function RootTabs() {
  return (
    <Tab.Navigator screenOptions={{ headerShown: false, tabBarActiveTintColor: colors.primary }}>
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Partners" component={PartnersScreen} />
      <Tab.Screen name="Train" component={TrainScreen} />
      <Tab.Screen name="Eat" component={EatScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}
```

- [ ] **Step 6: Run it to confirm it passes**

Run: `npm test -- RootTabs.test`
Expected: PASS (2 tests).

- [ ] **Step 7: Wire the app root** — `src/App.tsx`

```tsx
import { NavigationContainer } from '@react-navigation/native';
import { RootTabs } from '@/navigation/RootTabs';

export default function App() {
  return (
    <NavigationContainer>
      <RootTabs />
    </NavigationContainer>
  );
}
```

Then replace the root `App.tsx` (created by the template) with a re-export:
```tsx
export { default } from './src/App';
```

- [ ] **Step 8: Typecheck + test full suite**

Run: `npm run typecheck && npm test`
Expected: typecheck clean; all tests PASS.

- [ ] **Step 9: Commit**

```bash
git add -A && git commit -m "feat: 5-tab navigation with placeholder screens"
```

---

## Task 8: Supabase local stack + first migration + RLS test harness

**Files:**
- Create: `supabase/` (via CLI), `supabase/migrations/0001_init.sql`, `supabase/tests/profiles_rls.test.sql`, `src/lib/supabase.ts`

- [ ] **Step 1: Initialize Supabase + start local stack**

Run:
```bash
supabase init
supabase start
```
Expected: prints local API URL + anon key + studio URL. Record the API URL/anon key into a local `.env` (copy from `.env.example`).

- [ ] **Step 2: Write the initial migration** — `supabase/migrations/0001_init.sql`

```sql
-- profiles: 1:1 with auth.users
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  first_name text not null,
  last_initial text,
  dob date not null,
  goal text,
  level text,
  schedule_pref text,
  looking_for_types text[] default '{}',
  looking_for_text text,
  about text,
  discoverable boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- A user can read any discoverable profile, and always their own.
create policy profiles_select on public.profiles
  for select using (discoverable = true or id = auth.uid());

-- A user can insert only their own row.
create policy profiles_insert on public.profiles
  for insert with check (id = auth.uid());

-- A user can update only their own row.
create policy profiles_update on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());
```

- [ ] **Step 3: Apply the migration**

Run: `supabase db reset`
Expected: migration applies cleanly; no SQL errors.

- [ ] **Step 4: Install the test-helpers extension** (the robust way to create auth users in tests)

Directly inserting into `auth.users` is fragile (many NOT NULL columns, version-dependent). Use the community `supabase_test_helpers`, which provides `tests.create_supabase_user`, `tests.get_supabase_uid`, and `tests.authenticate_as`.

Create a **test-only** setup migration `supabase/tests/00_setup.sql`:
```sql
-- Installs pgTAP + supabase_test_helpers for the local test DB.
create extension if not exists pgtap;
-- Follow https://github.com/usebasejump/supabase-test-helpers : vendor its
-- `supabase_test_helpers.sql` into supabase/tests/ and \i it here, OR install
-- via: select dbdev.install('basejump-supabase_test_helpers'); (database.dev)
```
Run `supabase test db` once after wiring the helpers to confirm `tests.create_supabase_user(...)` resolves before writing the assertions.

- [ ] **Step 5: Write the pgTAP RLS test** — `supabase/tests/profiles_rls.test.sql`

```sql
begin;
select plan(2);

-- Create two users via the helper (handles auth.users internals).
select tests.create_supabase_user('alice');
select tests.create_supabase_user('bob');

-- Seed profiles as the privileged setup role.
insert into public.profiles (id, first_name, dob, discoverable) values
  (tests.get_supabase_uid('alice'), 'Alice', '1990-01-01', true),
  (tests.get_supabase_uid('bob'),   'Bob',   '1991-01-01', false);

-- Act as Alice.
select tests.authenticate_as('alice');

-- Alice can update her own row.
select lives_ok(
  format($$ update public.profiles set about = 'hi' where id = %L $$, tests.get_supabase_uid('alice')),
  'user can update their own profile'
);

-- Alice cannot update Bob's row (RLS blocks it: value stays null).
update public.profiles set about = 'hack' where id = tests.get_supabase_uid('bob');
select is(
  (select about from public.profiles where id = tests.get_supabase_uid('bob')),
  null,
  'user cannot update another user''s profile'
);

select * from finish();
rollback;
```

- [ ] **Step 6: Run the RLS test**

Run: `supabase test db`
Expected: PASS (2 tests). This establishes the RLS-testing pattern reused by every later plan. (Subsequent client-wrapper steps below continue at Step 7.)

- [ ] **Step 7: Add the Supabase client wrapper** — `src/lib/supabase.ts`

```ts
import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { requireEnv } from './env';

export const supabase = createClient(
  requireEnv('EXPO_PUBLIC_SUPABASE_URL'),
  requireEnv('EXPO_PUBLIC_SUPABASE_ANON_KEY'),
  {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  },
);
```

- [ ] **Step 8: Install client deps**

Run:
```bash
npx expo install @supabase/supabase-js @react-native-async-storage/async-storage react-native-url-polyfill
```
Expected: installs.

- [ ] **Step 9: Typecheck**

Run: `npm run typecheck`
Expected: clean.

- [ ] **Step 10: Commit**

```bash
git add -A && git commit -m "feat: Supabase local stack, profiles migration + RLS test harness, client wrapper"
```

---

## Task 9: Wire init + analytics/sentry into app start

**Files:**
- Modify: `src/App.tsx`

- [ ] **Step 1: Initialize observability on mount** — edit `src/App.tsx`

```tsx
import { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { RootTabs } from '@/navigation/RootTabs';
import { initAnalytics, track } from '@/lib/analytics';
import { initSentry } from '@/lib/sentry';

export default function App() {
  useEffect(() => {
    initSentry();
    initAnalytics();
    track('app_opened');
  }, []);
  return (
    <NavigationContainer>
      <RootTabs />
    </NavigationContainer>
  );
}
```

- [ ] **Step 2: Typecheck + test**

Run: `npm run typecheck && npm test`
Expected: clean + all PASS.

- [ ] **Step 3: Commit**

```bash
git add -A && git commit -m "feat: initialize Sentry + analytics on app start"
```

---

## Task 10: CI pipeline

**Files:**
- Create: `.github/workflows/ci.yml`

- [ ] **Step 1: Add the workflow** — `.github/workflows/ci.yml`

```yaml
name: CI
on:
  push: { branches: [main] }
  pull_request: {}
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '20', cache: 'npm' }
      - run: npm ci
      - run: npm run lint
      - run: npm run typecheck
      - run: npm test -- --ci
```

- [ ] **Step 2: Verify the same commands pass locally** (CI parity)

Run: `npm ci && npm run lint && npm run typecheck && npm test -- --ci`
Expected: all green.

- [ ] **Step 3: Commit**

```bash
git add -A && git commit -m "ci: lint + typecheck + test on push/PR"
```

---

## Task 11: EAS dev-build config

**Files:**
- Create: `eas.json`, `app.config.ts`
- Remove: `app.json` (replaced by `app.config.ts`)

- [ ] **Step 1: Convert config to `app.config.ts`** (env-driven; native modules land later)

```ts
import { ExpoConfig } from 'expo/config';

const config: ExpoConfig = {
  name: 'Gymly',
  slug: 'gymly',
  scheme: 'gymly',
  version: '0.1.0',
  orientation: 'portrait',
  ios: { supportsTablet: false, bundleIdentifier: 'com.gymly.app' },
  android: { package: 'com.gymly.app' },
  plugins: ['expo-dev-client'],
  extra: { eas: { projectId: '' } }, // filled by `eas init`
};

export default config;
```

Then delete `app.json`:
```bash
git rm app.json
```

- [ ] **Step 2: Install dev client + create `eas.json`**

Run:
```bash
npx expo install expo-dev-client
```
`eas.json`:
```json
{
  "cli": { "version": ">= 5.0.0" },
  "build": {
    "development": { "developmentClient": true, "distribution": "internal" },
    "preview": { "distribution": "internal" },
    "production": {}
  }
}
```

- [ ] **Step 3: Link the EAS project** (requires Expo login — interactive; run yourself)

Run: `eas init`
Expected: writes `projectId` into `app.config.ts` `extra.eas.projectId`. (If interactive login is needed, run `eas login` first.)

- [ ] **Step 4: Typecheck config**

Run: `npm run typecheck`
Expected: clean.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "build: EAS dev-client config + env-driven app.config.ts"
```

---

## Task 12: Health-integration spike (de-risk before committing the timeline)

This is a **spike** (spec §14): prove the health native modules build into a dev client under the pinned Expo SDK. Output is a working dev build + a findings doc — not a unit test.

**Files:**
- Create: `docs/superpowers/spikes/health-integration-spike.md`

- [ ] **Step 1: Add the libraries (config plugins)**

Run:
```bash
npx expo install react-native-health react-native-health-connect
```
Expected: installs. Add their config plugins to `app.config.ts` `plugins` array per each library's README (HealthKit usage strings for iOS; Health Connect permissions/`PermissionsRationaleActivity` for Android).

- [ ] **Step 2: Build a dev client for one platform**

Run (iOS example; requires Apple credentials / simulator build):
```bash
eas build --profile development --platform ios --local
```
Expected: a dev-client build completes. (If `--local` toolchain is unavailable, use cloud build: drop `--local`.)

- [ ] **Step 3: Verify a trivial read** — in a scratch screen, request permission and read today's step count on a physical device; confirm a number returns.

Expected: a step value (or a clean permission-denied path) — no crash.

- [ ] **Step 4: Record findings** — `docs/superpowers/spikes/health-integration-spike.md`

Document: exact library versions, config-plugin entries used, iOS Info.plist strings added, Android declaration steps, whether New Architecture was required, any blockers, and a go/no-go for the planned Plan 5 timeline.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "spike: verify HealthKit/Health Connect dev-client build + findings"
```

---

## Task 13: Legal templates (launch floor — spec D11)

**Files:**
- Create: `docs/legal/terms-of-service.md`, `docs/legal/privacy-policy.md`, `docs/legal/community-guidelines.md`

- [ ] **Step 1: Add template Terms of Service** — `docs/legal/terms-of-service.md`

Start from a reputable generator/template and include, at minimum: 18+ representation; **assumption of risk + liability limitation for in-person meetings**; prohibited-conduct list (harassment, solicitation, off-platform luring); content license; account termination/ban rights; governing law + dispute resolution; and a pointer to the privacy policy. Mark the top: `STATUS: TEMPLATE — lawyer review required before enabling payments / meetup features / >2k MAU (spec D11).`

- [ ] **Step 2: Add Privacy Policy** — `docs/legal/privacy-policy.md`

Must cover (HealthKit/Play health declarations require it): what data is collected (account, gym, activity/health, coarse location), how it's used, that health/activity/location are **not** shared with advertisers/analytics, third-party sub-processors, retention, and user rights (export/delete). Same TEMPLATE status banner.

- [ ] **Step 3: Add Community Guidelines** — `docs/legal/community-guidelines.md`

Behavioral rules + reporting/enforcement summary referenced by onboarding step 6.

- [ ] **Step 4: Commit**

```bash
git add -A && git commit -m "docs: template ToS, privacy policy, community guidelines (D11 launch floor)"
```

---

## Phase 0 Done — Definition of Done

- [ ] `npm run lint && npm run typecheck && npm test` all green locally and in CI.
- [ ] App boots to a 5-tab shell on a dev client.
- [ ] `supabase test db` passes the profiles RLS test (harness proven).
- [ ] Analytics wall + Sentry scrubber are unit-tested and wired at startup.
- [ ] An EAS dev build is producible; health spike findings are recorded with a go/no-go.
- [ ] Template legal docs exist with the TEMPLATE/lawyer-review banner.

---

## Deferred from spec §15 Phase 0 (built where first used — YAGNI)

Three items the spec lists under "Phase 0" are intentionally moved to the plan that first needs them, to keep each plan's output shippable and avoid building dormant code without a consumer:

- **Entitlement engine + `usage_counters` (dormant)** → **Plan 1**, where check-in gating and abuse rate-limits are the first real consumers (the atomic check-and-increment RPC is built and tested there).
- **Expo push registration + `device_tokens` table** → **Plan 3** (chat), the first feature that sends a notification.
- **PostGIS, Storage, and Realtime enablement** → enabled in the plan that uses each (PostGIS + column-protected gym view in **Plan 1/2**, Realtime Broadcast in **Plan 3**, Storage when avatars/photos arrive). Phase 0 only proves the Supabase + RLS + migration + test harness.

## What's next (plan series)

Plan 1 · Identity & gate (auth, resumable onboarding, gym search/select, geofenced check-in). Then Plans 2–6 per the series table in the spec. Each reuses the RLS test harness, the analytics wall, and the design system established here.
