# Spike: HealthKit / Health Connect integration (Phase 0 — Task 12)

> **STATUS: DEFERRED — not executed in the build environment.**
> This spike requires a **physical device + an EAS dev-client build + interactive Expo login**,
> none of which were available where Phase 0 was implemented (no Docker, headless, no device).
> It remains a Phase-0, **store-release-gating** de-risk item (spec §8 M14, §14, §15) and must be
> completed before committing the Plan 5 (Activity tracking) timeline.

## Why this matters

Activity tracking (steps + active calories) is the only part of the app that needs **native modules
that do not run in Expo Go** — they require a custom dev client. Google Fit is dead, so Android must
use **Health Connect**. Both platforms have store-release-gating paperwork. We de-risk this *before*
building the feature so a config-plugin or review blocker doesn't surprise the Plan 5 schedule.

## What to run (when a device + Expo login are available)

```sh
npx expo install react-native-health react-native-health-connect
# add their config plugins to app.config.ts `plugins`
eas login
eas build --profile development --platform ios     # and/or android
# install the dev client on a physical device, then read today's step count
```

## Questions this spike MUST answer (record findings below)

1. Do `react-native-health` and `react-native-health-connect` provide **config plugins** that build
   cleanly under the pinned **Expo SDK 56** + React Native 0.85 + New Architecture? (RN 0.85 defaults
   to New Arch — verify both libs are compatible, or document the workaround.)
2. iOS: exact **HealthKit entitlement** + `Info.plist` usage strings needed (via the config plugin).
3. Android: **Health Connect** permissions, the exported `PermissionsRationaleActivity`, version
   handling, and the **Play Console health-data declaration form** + a reachable health privacy-policy URL.
4. Can we read **steps + active energy** read-only on a physical device, and is the permission-denied
   path clean (no crash)?
5. Confirm the single `ActivityProvider` interface (one wrapper, platform-specific impls) is viable.

## Findings

_TBD — fill in after running the spike. Conclude with a GO / NO-GO for the Plan 5 timeline and any
blockers or workarounds discovered._
