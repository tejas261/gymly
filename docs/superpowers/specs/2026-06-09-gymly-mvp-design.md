# Gymly — MVP Design Document

**Date:** 2026-06-09
**Status:** Draft for review (rev. 2 — post adversarial review)
**Working name:** Gymly
**Scope:** The differentiator-led MVP slice, with later phases sketched. Reflects a deliberate **"lower the risk surface"** posture: minimize what creates legal/safety obligations, gate hard on real-gym presence, and document accepted residual risks with upgrade triggers.

---

## 0. Decision Log (load-bearing choices)

| # | Decision | Rationale | Residual risk / upgrade trigger |
|---|---|---|---|
| D1 | **Stack:** React Native + Expo + Supabase + (later) RevenueCat | Solo-lean velocity, all SDKs available, Postgres = low lock-in | — |
| D2 | **MVP = differentiator-led:** foundation + onboarding + activity + partner finder (directory+board+chat) + light free content | Lead with the unique wedge, defer commodity content fights | — |
| D3 | **No user-uploaded photos at launch** — initials/avatars only | Removes CSAM/minor-imagery liability + image-moderation cost entirely; trust comes from D4 | Photos + selfie verification + CSAM pipeline (Thorn Safer/PhotoDNA + NCMEC reporting) ship **together** in Phase 2; do not enable photos before that stack exists |
| D4 | **Mandatory geofenced gym check-in** before full directory access | Proves real local membership; primary anti-stalker/anti-fake control | Spoofable GPS is residual; mitigate with re-check cadence + anomaly flags; upgrade to stronger presence signals if abused |
| D5 | **18+ only**, DOB-gated; **17+ store rating** | Legal floor for stranger contact | Self-asserted age is residual (no photos = no age-estimation); mitigate via locked DOB, gym check-in, report/ban-on-discovery, no in-app image/PII exchange |
| D6 | **No women-only mode at launch** — neutral filters only (goal/schedule/level) | Self-asserted gender makes "women-only" false safety | Add **verified** women-only once selfie verification ships (Phase 2) |
| D7 | **Everything free at launch; no meters** | Network density must come before monetization; metering starves liquidity | Entitlement engine built but dormant; turn on per the §7 trigger + math |
| D8 | **Same-gym discovery only at launch** (no nearby-gym radius) | Simplest, and check-in is per-gym; lowers exposure | Add nearby-gym bands later if density needs it |
| D9 | **Chat built on Supabase Realtime**, moderated **before** delivery via service-role Broadcast | Avoids Stream's ~$399/mo cliff; keeps moderation enforceable | Re-evaluate Stream if abuse/scale outpaces self-built tooling (§17) |
| D10 | **"Lighter interactions":** in-app text only, PII/contact stripping, safety nudges; **no in-app meetup/event scheduling** | Don't facilitate the riskiest action; users meet at their shared public gym on their own | Document; revisit with full safety stack + legal review |
| D11 | **Template-based ToS/privacy/community-guidelines + assumption-of-risk** at launch; full lawyer review deferred | Lean budget; *a* ToS is mandatory for store + HealthKit | **Upgrade trigger:** before turning on payments, before any meetup/event feature, or > ~2k MAU — get lawyer-drafted ToS (~$2–6k) |

---

## 1. Vision & Positioning

A cross-platform fitness app whose **wedge is social, not content**: it helps you find a real training partner at *your* gym. The content space (workouts, recipes, tracking) is dominated by giants; competing there head-on as a solo founder loses. Gymly's defensible angle is **local liquidity** — being where the people at *your specific gym* connect, spot each other, and stay accountable. Content and tracking exist to build daily habit and make profiles meaningful, not to out-library incumbents.

**One-line:** *Find your gym partner, then train better together.*

**Primary user:** Broad — from beginners wanting accountability to serious lifters wanting a reliable spotter. Shared need: **a consistent partner + a place to track and learn.**

---

## 2. Scope

### In scope (MVP / Phase 1)

| Area | What ships |
|---|---|
| **Foundation** | RN+Expo (dev-client) shell, 5-tab nav, design system, Supabase (Auth, Postgres+RLS, Realtime, Storage, Edge Functions, PostGIS), entitlement engine (dormant), push, walled analytics, Sentry (PII-redacted), EAS build/OTA, CI |
| **Onboarding** | Lean & progressive, **resumable**: sign-up → 18+ & name → pick gym → goal+level → looking-for → accept ToS → **check-in gate** → Home. Health/availability deferred to in-app nudges. *No photo step (D3).* |
| **Activity tracking** | Read-only HealthKit / Health Connect: steps + active calories on Home. Foreground/daily pull. (Dev-client native modules — see §14.) |
| **Partner finder (hero)** | Same-gym directory (browse + neutral filters), intent **Board** (post/reply), profiles (initials/avatar), connection requests + **Requests** surface, **1:1 chat** (moderated-before-delivery), full lightweight safety layer |
| **Safety & trust** | 18+ gate, locked DOB, mandatory gym check-in, ToS-before-matching, report/block/mute, account-level ban + re-registration throttles, coarse location only, text moderation + PII stripping, safety center, retention/deletion + account-delete flow |
| **Light content** | **Train:** small curated set of prerecorded workouts (free forever). **Eat:** a handful of curated recipes with nutrition breakdown |
| **Entitlements** | Built and server-authoritative, but **all features free** at launch (D7); used now only for abuse rate-limits + check-in gating |

### Deferred (built later, not forgotten)

Phase 2: selfie verification → **photos** + **verified women-only** + CSAM pipeline; paywall + RevenueCat; richer content + Directus CMS; supplement affiliate (with web/newsletter traffic); availability matching; nearby-gym bands.
Phase 3+: food-photo→nutrition AI (Gemini+USDA); full nutrition engine (USDA/OFF import + macro calc + meal planning); live trainer sessions (Daily); programs; gamification; wearables; web app; in-app commerce only if affiliate proves demand.

### Non-goals (now)

In-app supplement store (affiliate only, and not until there's web traffic — §7.2); custom ML; precise-location sharing; in-app meetup/event scheduling; group chat.

---

## 3. Information Architecture

Five bottom tabs: **Home** (greeting, today's steps/active-kcal ring, partner activity peek, one suggested workout) · **Partners** *(hero — Members | Board toggle + Requests)* · **Train** (free workouts) · **Eat** (recipes) · **Profile** (profile, gym, settings, safety center, account/data controls).

---

## 4. Feature Specs

### 4.1 Onboarding (lean, progressive, resumable)

Steps (each one screen; **progress persisted server-side; user resumes at first incomplete step** on relaunch):

1. **Sign up** — Apple / Google / email (Supabase Auth). New-account throttles + per-device caps (anti-ban-evasion, §5).
2. **Age 18+ & name** — DOB age gate. Under-18 → recorded rejection + **trivial-retry prevention** (no instant re-entry of a new DOB). First name + optional last initial. **DOB is locked after submit** (change requires support).
3. **Pick your gym 📍** — search the local `gyms` table (seeded from OSM); Places only as gap-fallback (debounced, cached, server call-capped). **Zero-results path:** user-add a gym (pending) or skip-and-nudge. Required (matching anchor).
4. **Goal + level** — goal (lose weight / build muscle / general / strength / endurance) + level (beginner/intermediate/advanced). One tap each.
5. **What you're looking for** — intent types (spotter / accountability / same-goal / classes / running / beginner-help) + short free-text line. **Free-text is PII-scrubbed** (phone/email/handle/URL stripped or held — §5).
6. **Accept ToS + community guidelines** — versioned, timestamped; **blocks entry to matching** until accepted (D11).
7. **Gym check-in gate (D4)** — to access the directory/board, perform a one-time **geofenced check-in** at the gym (within ~150m of gym coords). Re-check required every 30 days. Until checked in, Home + content are usable but Partners shows a "check in at your gym to unlock" state.

Target: < ~75s to Home (check-in completes on first gym visit). Deferred + nudged later: connect Health, weekly availability, body metrics, notification permission (asked contextually on first connect).

**Acceptance:** a fresh user cannot reach the directory without (a) 18+ DOB, (b) accepted ToS, (c) a valid check-in; killing the app mid-flow resumes at the right step.

### 4.2 Partner finder — Members directory

- **Scope:** members sharing the **same `gym_id`** (D8). No nearby radius at launch.
- **Filters (neutral only, D6):** goal, schedule window, level. *No gender filter at launch.*
- **Row:** **initials/avatar** (no photo), first name + age, goal · schedule · "at your gym", **Connect**.
- **Data minimization (M5):** un-connected viewers see coarse info only; granular schedule and free-text reveal post-connect. New accounts are **rate-limited** on profile views/contacts/day (anti-enumeration), independent of monetization.
- **Connect flow:** Connect → connection request → recipient **accepts/declines** in **Requests** → on accept a 1:1 conversation opens. No chat before accept (except Board, §4.3). Decline allows re-request only after a cooldown + cap (anti-harassment).
- **Empty/cold-start state:** never blank — surface Board + invite CTA.

### 4.3 Partner finder — Board

- **Post:** type, text (**PII-scrubbed + moderated before publish**), optional time window. **Expiry:** time-bound posts expire **24h after the stated window** (or 24h after creation if none); general posts expire **7 days after creation**.
- **Feed:** posts from same-gym members, newest first, filter by type.
- **Reply → consent model (M2):** **posting to the Board = consent to be replied to.** A reply opens (or reuses) a 1:1 conversation with the poster; poster retains block/report. This is the one consented exception to "no chat before accept."
- One conversation per pair (canonical-ordered unique constraint); a reply reuses any existing conversation.

### 4.4 Profile

- Initials/avatar, first name + age (display rule: exact age; revisit as band if requested), gym + "at your gym", goal/level/schedule chips, "Looking for", "About" (post-connect for granular fields).
- Owner edits; viewers get **Connect** + **⋯ (Report / Block / Mute)**.
- **Mute (defined):** silences notifications + optionally hides the conversation; one-directional; invisible to target; no discovery effect. Backed by a `mutes` table.
- **Discoverability control:** "pause/hide me" toggle.

### 4.5 Chat (Supabase Realtime, moderated-before-delivery)

- 1:1 only. Conversation created on connection-accept or board-reply; **unique per pair**.
- **Transport (M4):** message inserted as `pending` (RLS hides `pending` from the recipient); a Postgres webhook/Edge Function runs moderation; **only a service-role Broadcast reveals the approved message.** Clients subscribe to a **Broadcast** channel, **not** `postgres_changes` (which could be read unfiltered and bypass moderation). Sender sees optimistic "sending → sent/under-review/failed".
- **Moderation (B4, layered):** keyword/regex + OpenAI Moderation + an LLM-judge pass for harassment/grooming/scam/**off-platform-handoff** detection. **PII/contact-info stripping** on message bodies.
- **Per-message push** via a post-approval server trigger → Expo Push to the recipient's `device_tokens` (push can't originate from a backgrounded client). **Default lock-screen content is generic** ("New message", no name) for coercion-safety; user can opt into rich previews.
- Conversation actions: report / block / mute. **Block** (see §5) closes the conversation, server-side **and the client unsubscribes its Realtime channel**, and suppresses presence/push between the pair.

### 4.6 Activity tracking

- `react-native-health` (HealthKit) / `react-native-health-connect` (Health Connect; Google Fit is dead) behind one `ActivityProvider` interface.
- v1 reads **steps + active energy**, read-only, on foreground + once/day (no background sync). Permission-denied and partial-permission states are first-class (Home shows a "connect Health" card; no nagging).
- **Health data never leaves for analytics** (§8). **Native modules require a dev client (not Expo Go)** — see §14.

### 4.7 Content — Train & Eat

- **Train:** curated workouts = metadata row (title, duration, level, muscle groups, instructions) + **Bunny.net Stream** video. **Playback:** `expo-video` (not deprecated `expo-av`); a **"mint signed Bunny URL" Edge Function** issues a token with TTL > max video length (handle renewal; avoid IP-lock on mobile). **Free forever.**
- **Eat:** curated recipes (ingredients, steps, nutrition: kcal/protein/carbs/fat) in our DB. (Phase 3 adds the USDA + Open Food Facts engine for scale.)
- Authored via Supabase Studio (Directus later).

---

## 5. Safety & Trust (first-class)

- **Age (D5):** 18+ DOB gate, locked DOB, recorded under-18 rejection with retry prevention, 17+ store rating. (No photos → no age-estimation; residual risk documented in D5.)
- **Real-membership gate (D4):** mandatory geofenced gym check-in before directory/board access; 30-day re-check; anomaly flags on rapid gym-hopping; **new-account view/contact caps**.
- **Consent:** versioned ToS + community guidelines accepted before matching (D11).
- **No photos (D3):** eliminates the CSAM-hosting surface at launch. (When photos arrive in Phase 2: private-bucket upload → CSAM + NSFW moderation → set URL only on pass; selfie verification; NCMEC CyberTipline reporting + evidence-preservation runbook; report reasons for impersonation/non-consensual imagery.)
- **No women-only at launch (D6):** neutral filters only; "verified women-only" arrives with selfie verification.
- **Reporting & enforcement:** report / block / mute on every profile, conversation, and post. **Report taxonomy** with reasons (harassment, spam/scam, impersonation, inappropriate, safety threat) and an **expedited imminent-harm path**. Solo-realistic **best-effort SLA** (documented, not 24/7) + auto-mute-on-report option + reported-content hold pending review + admin action set (warn/suspend/ban) + **appeals** + logged enforcement actions.
- **Block (M8) — single source of truth:** an `is_blocked(a,b)` SQL helper applied uniformly across profiles, directory, board, board_replies, connections, conversations, messages, and **Realtime presence/typing**; indexed both directions. Blocking unsubscribes live channels, rotates/withholds any signed asset URLs, and suppresses push.
- **Account-level ban + ban-evasion (M10):** ban at the auth layer (distinct from per-pair block); new-account throttles + per-device caps + privacy-respecting device/behavioral signals to re-apply bans on re-registration (GDPR lawful basis: legitimate interest — safety).
- **Content moderation:** text moderation + PII/contact stripping on messages, board posts, and free-text profile fields.
- **Safety center:** meet-in-public/at-the-gym guidance, how to report, emergency resources.
- **Data protection:** health/activity/location walled off from all third-party analytics/ads (§8).

---

## 6. Gym Data

- **Seed (batch, not live):** OpenStreetMap/Overpass → `gyms` table (ODbL attribution). **Live search hits the local table first**, Google **Places only as gap-fallback** (session tokens, debounce, **hard server-side call cap**). Overpass is a seed source, not a query backend.
- **Coords (M6):** gyms store **precise** coordinates **server-side only**. "Coarse" describes only what is *exposed* (always just "at your gym" at launch). The `gyms` table's geometry column is **never** returned to clients — served via a geometry-omitting **view**/`SECURITY DEFINER` RPC with column-level `REVOKE`. Check-in geofence math runs in a `SECURITY DEFINER` function. (RLS is row-level, not column-level — this is why a view/RPC is required.)
- Unknown gyms: user-add (pending light verification) to avoid dead-ends.

---

## 7. Monetization (engine built, dormant at launch — D7)

### 7.1 Freemium plan (turns on later)

- **At launch: everything free, no meters.** The entitlement engine + monthly counters exist but gate nothing paid; they're used only for **abuse rate-limits** and **check-in gating**.
- **When turned on (post-traction):** prerecorded **workouts stay free forever**; browsing the directory + reading the board **stay free** (liquidity). Premium ("Gymly Plus") monetizes **lower-stakes value first** — advanced filters, who-viewed-you, verified badge, full recipe library, nutrition history/insights, food-photo scans — **before** ever metering the liquidity-critical connect action.
- **Entitlement integrity (M7):** clients can never INSERT/UPDATE `entitlements`/`usage_counters` (RLS deny). Connect/board-reply/checkable actions go through a `SECURITY DEFINER` RPC that **atomically checks-and-increments** under a transaction (no double-spend). Reset = calendar-month key `YYYY-MM` (UTC) computed at read time. Billing via **RevenueCat** over IAP (Apple Small Business Program, 15%), Stripe for any web.
- **Trigger to enable monetization:** a gym reaches a defined density/retention threshold AND blended infra cost approaches the free-tier ceilings (§17). The paywall is **gym-density-aware** so it never fires into an empty network.

### 7.2 Supplement affiliate — **experimental upside, unmodeled (M16)**

Demoted: affiliate links must live **off-app** (web/newsletter, never in-app outbound) for store compliance, but **no web app ships until Phase 3**, so the MVP drives ~zero affiliate traffic. Treated as **future upside, not MVP revenue.** When pursued: Impact/ShareASale, deep links, **FTC disclosure + FDA disclaimer**, and the web/newsletter audience work pulled earlier with real open/click/conversion math.

### 7.3 Business-model reality (M15)

Honest math to validate before relying on it: revenue ≈ MAU × paid-conversion% × price × (1 − store take). At plausible early numbers this **funds infra but not a salary** until meaningful MAU across multiple dense gyms. Implication: optimize for **liquidity and retention first**; monetization is a later switch, not a launch feature. A small **per-gym acquisition budget** line belongs in the go-to-market (§16).

---

## 8. Privacy, Security & Compliance

- **FTC Health Breach Notification Rule** (bites D2C fitness apps — GoodRx/BetterHelp/Flo/Premom fined): health/activity/precise-location **never** to Meta/Google/analytics SDKs. PostHog gets only a **server-side-allowlisted** set of non-health product events. **Sentry** runs with PII/health redaction + request-body capture disabled. Expo push carries no health/location.
- **HealthKit / Health Connect (M14):** dev-client only (no Expo Go); iOS needs entitlement + Info.plist usage strings + a community config plugin + physical device; Android needs an exported `PermissionsRationaleActivity`, version handling, and a **Play Console health-data declaration + reachable health privacy-policy URL**. These **gate store release** — a Phase-0 **spike** verifies config-plugin support under the pinned Expo SDK before timelining.
- **RLS** is the primary authz boundary on every table; **column-level protection** (views/RPCs) guards gym coordinates (§6). RLS + column-privilege + concurrency policies are tested as first-class artifacts (§14).
- **Data lifecycle / retention matrix (M9):**

| Data | Retention | On account delete |
|---|---|---|
| Profile/PII | While active | Hard-deleted; vanishes from directory/board/matching immediately |
| Messages | Retain for safety window, then purge/anonymize | Purged/anonymized (counterparty copy handled per policy) |
| Reports / blocks / moderation logs | Retained post-deletion (legitimate-interest/legal basis); reported content preserved | Retained (safety) |
| Activity/health | Minimal; deleted on disconnect | Deleted promptly |
| Avatars (no photos v1) | n/a | n/a |

- **Product surfaces (Apple-required):** self-serve in-app **account deletion** with full server-side cascade; data **export**; **deactivate/pause-discovery**; sign-out. Conversation-on-block behavior: frozen read-only for the non-blocker, removed from the blocker's list.
- **Runbooks:** breach-notification (amended FTC HBNR + GDPR Art. 33/34); suspected-minor; (Phase 2) CSAM/NCMEC. **Sub-processor inventory** maintained.
- **Secrets:** all 3rd-party keys server-side (Edge Functions), never in the client bundle.
- **Store policy:** UGC/safety (report/block/age-gate) present for approval; payment anti-steering respected.

---

## 9. Technical Architecture

```
React Native (Expo dev-client, pinned SDK) ── TypeScript
  ├─ Navigation (5 tabs) · Design system · State (React Query + Zustand)
  ├─ ActivityProvider → HealthKit / Health Connect (native modules, dev-client)
  ├─ Video → expo-video + Bunny.net (signed URL via Edge Fn)
  └─ Supabase client → Auth · Postgres(RLS) · Realtime(Broadcast) · Storage
                              │
   Postgres SECURITY DEFINER RPCs (pure-DB, no cold start):
   ├─ matching/ranking (PostGIS, same-gym, filters)         ← keeps coords server-side
   ├─ connect / board-reply / check-in (atomic check+increment)
   └─ gym search (local table first) · is_blocked() helper
   Supabase Edge Functions (secrets / external HTTP only):
   ├─ moderation pipeline (regex + OpenAI + LLM-judge) → Broadcast reveal
   ├─ post-approval push trigger → Expo Push
   ├─ Places gap-fallback (capped) · mint Bunny signed URL
   └─ (Phase 2+) RevenueCat webhooks · food-AI proxy
   3rd-party: Bunny.net · OpenAI Moderation · Expo Push · Places(fallback)
              (P2) selfie-verify · CSAM(Thorn/PhotoDNA)  (P3) Gemini · Daily · USDA/OFF
   Ops: PostHog (walled) · Sentry (redacted) · Supabase Studio→Directus
```

**Placement rule (minor fix):** pure-DB logic (matching, entitlement check+increment, block checks) lives in **Postgres RPCs** (no cold start, coords stay server-side); Edge Functions are reserved for **secrets/external HTTP** (moderation calls, push, Places, Bunny signing, webhooks).

**Modules (single-purpose, independently testable):** `auth` · `onboarding` · `profile` · `gyms` · `checkin` · `matching` · `connections` · `chat` · `board` · `safety/moderation` · `activity` · `content` · `entitlements` · `notifications`. Vendor clients (`supabase`, `analytics`, `activityProvider`, `video`, `push`) are thin, swappable wrappers.

---

## 10. Data Model (key tables, RLS-protected)

- **profiles** — id(→auth.users), first_name, last_initial, dob *(locked)*, gender *(enum, P2 use)*, avatar_seed, goal, level, schedule_pref *(enum)*, looking_for_types[], looking_for_text, about, discoverable(bool), created_at.
- **partner_preferences** — user_id, goal/schedule/level filters. *(gender/women-only deferred to P2.)*
- **gyms** — id, name, source(osm/places/user), osm_id/place_id, **geom (PostGIS, server-only, never selected by clients)**, address, verified. Served via geometry-omitting view/RPC.
- **gym_memberships** — user_id, gym_id, is_primary.
- **checkins** — user_id, gym_id, checked_in_at, expires_at (30d). Written via SECURITY DEFINER geofence RPC.
- **connections** — id, requester_id, addressee_id, status(pending/accepted/declined/cancelled/blocked), created_at, updated_at; **unique canonical pair**; re-request cooldown enforced.
- **conversations** — id, created_from(connection/board), participant_a, participant_b; **unique per canonical pair**.
- **messages** — id, conversation_id, sender_id, body, moderation_status(pending/approved/blocked), created_at. (RLS hides non-approved from recipient.)
- **board_posts** — id, gym_id, author_id, type, body, time_window, expires_at, moderation_status.
- **board_replies** — id, post_id, author_id, conversation_id. (Links post↔conversation only.)
- **reports** — id, reporter_id(nullable for auto-flag), source(user/auto), target_type, target_id, reason, status.
- **blocks** — blocker_id, blocked_id (indexed both ways; `is_blocked()` helper).
- **mutes** — muter_id, muted_id, hide_conversation(bool).
- **bans** — user_id, reason, device/signal refs, created_at.
- **device_tokens** — user_id, expo_token, platform, updated_at.
- **workouts** — id, title, duration, level, muscle_groups[], instructions, bunny_video_id, is_free.
- **recipes** — id, title, ingredients[], steps[], nutrition(jsonb), is_free.
- **activity_daily** — user_id, date, steps, active_kcal. *(Never to analytics.)*
- **entitlements** — user_id, plan, status. **usage_counters** — user_id, metric, period(`YYYY-MM`), count. *(Client read-only; written only by RPC.)*
- **tos_acceptances** — user_id, version, accepted_at.

---

## 11. Matching Logic

- **Candidates:** same `gym_id` (D8), discoverable, checked-in. Run in a `SECURITY DEFINER` RPC (coords never leave server).
- **Filters:** goal/schedule/level (neutral only at launch).
- **Exclusions:** self, already-connected, `is_blocked()` either way, declined-within-cooldown, banned, non-discoverable, expired check-in.
- **Ranking:** explainable SQL score = schedule overlap + goal match + recent activity (+ verified, P2). No ML.

---

## 12. Error Handling & Edge Cases (with pinned behaviors)

- **Not checked in:** Partners shows "check in at your gym to unlock"; Home/content still work.
- **Empty gym:** never blank — Board + invite CTA + (later) nearby suggestion.
- **Health permission denied/partial:** app fully usable; "connect Health" card; no nagging.
- **Gym not found:** user-add (pending), never a dead-end.
- **Chat send fail / offline:** optimistic with retry + explicit failed state; `pending` moderation shows "under review" to sender; never silently dropped.
- **Moderation hold:** author sees status; content never silently disappears.
- **Blocked interactions:** excluded everywhere via `is_blocked()` (directory, board, search, chat, presence).
- **Onboarding interruption:** resume at first incomplete step; under-18 + photo-N/A handled.
- **Abuse caps hit (not monetization):** clear "daily limit reached" message with reset time.
- **3rd-party outage:** video/Places/moderation degrade gracefully with retry + cache; moderation outage **fails closed** (messages stay `pending`).

---

## 13. Analytics & Success Metrics

- **Tooling:** PostHog (allowlisted non-health events only), Sentry (redacted); spend caps + error sampling day one.
- **North-star:** weekly **connected & messaging pairs per active gym** (liquidity), not installs.
- **Funnel:** install → onboarding done → **checked-in** → first browse → connect sent → accepted → first message → repeat; D1/D7/D30; activations per gym.

---

## 14. Testing Strategy (with pass/fail criteria)

- **Unit:** matching/ranking; entitlement atomic check+increment + monthly reset; moderation gating; PII scrubber; geofence math; gym de-dupe.
- **RLS / column / concurrency (first-class):** prove a client **cannot** read others' messages, see `pending`/blocked content, exceed counters, write counters, **select gym coordinates**, or read blocked users via presence — and that concurrent connect spends don't double-count. Each is a named pass/fail test.
- **Integration:** connect→accept→chat; board post→reply→chat (consent path); report/block enforcement incl. presence + push suppression; check-in gating.
- **E2E (Detox/Maestro):** onboarding→check-in→Home; send/accept connect; send moderated message.
- **Manual device matrix:** HealthKit/Health Connect permission + read; push delivery; video playback iOS/Android.
- **Phase-0 spike:** verify HealthKit/Health Connect config-plugin support under the pinned Expo SDK **before** committing the timeline.

---

## 15. Phased Roadmap

- **Phase 0 — Foundation:** Expo dev-client scaffold + TS, design system, 5-tab nav, Supabase (Auth/DB/Storage/Realtime/PostGIS), RLS + column-protection skeleton, entitlement engine (dormant), Expo push + `device_tokens`, PostHog/Sentry (walled/redacted), EAS + CI, **health-integration spike**, template ToS/privacy.
- **Phase 1 — MVP wedge (this slice):** onboarding (+resume +check-in gate); gyms (seed + search); profiles (avatar); neutral-filter directory; Board (+consent reply); connections + Requests; 1:1 chat (moderated-before-delivery) + push; full §5 safety; account deletion/export; activity + Home; curated free workouts + recipes. **Ship to 1–3 seed gyms.**
- **Phase 2 — Trust + monetize:** selfie verification → photos (+CSAM pipeline +NCMEC) → verified women-only; paywall + RevenueCat (density-aware); richer content + Directus; availability matching; nearby-gym bands; affiliate **if** web/newsletter traffic exists; **lawyer-drafted ToS** (D11 trigger).
- **Phase 3+ — Expand:** food-photo→nutrition AI; full nutrition engine; live sessions (Daily); programs; gamification; wearables; web app; commerce only if justified.

---

## 16. Cold-Start Go-To-Market (critical, non-technical)

A matching app is worthless empty. **Gym-by-gym launch:** pick 1–3 local gyms, seed them (founder + early users + a few seeded board posts), saturate one before expanding. The **Board** (one post activates others), **check-in** (makes a gym feel real/local), and a **"invite a gym buddy" referral** are the in-product liquidity tools. Include a **small per-gym acquisition budget**. No engineering fixes a density problem — this plan is part of the product.

---

## 17. Cost (research-backed, 2026; corrected per review)

- **At launch (pre-revenue):** ~**$35–50/mo** infra (Supabase Pro $25 + amortized store fees) + Apple $99/yr, Google $25 once. **No image-moderation/CSAM cost** (D3 removes photos). Text moderation (OpenAI) ≈ $0–low.
- **Non-infra reality (the honest line items):** founder **moderation time** (priced at $0 in tables, real in practice); template ToS now, **lawyer ToS ~$2–6k at the D11 trigger**.
- **At ~10k MAU:** the binding Supabase constraint is **Realtime concurrency / Postgres connections at peak** (not the "2M events" headline) — budget by fan-out + presence. Watch cliffs: Bunny bandwidth, Storage egress (P2 photos), Places over-calling, PostHog autocapture, Sentry caps, Daily minutes (P3). Self-built chat avoids Stream's ~$399/mo; **switch-to-Stream trigger** = when abuse-tooling/ops cost exceeds Stream's price.

---

## 18. Risks & Mitigations

| Risk | Mitigation |
|---|---|
| Cold-start liquidity | Gym-by-gym, Board, check-in, referral; metric = liquidity; **no meters at launch (D7)** |
| Safety incident / minors | D3 (no photos), D4 (check-in), D5 (18+ locked DOB), report/block/ban, PII stripping, safety center, documented residual risk + upgrade triggers |
| Store rejection | Age-gate + report/block + health declarations + anti-steering in P0/P1; 17+ rating |
| FTC health-data leak | Hard wall + server allowlist + Sentry redaction |
| Moderation burden (solo) | Layered auto-moderation + report taxonomy + best-effort SLA (documented) + rate limits + ban-evasion controls; revisit when abuse outpaces tooling |
| Legal cost vs lean budget | Template ToS now; lawyer ToS at defined trigger (D11) |
| Vendor lock-in | Supabase = plain Postgres; thin wrappers |
| Solo bandwidth | Buy hard things; build only the wedge + owned data |

---

## 19. Open Questions / Assumptions

- **A1:** Mobile-first iOS + Android; no web at launch (web = P3).
- **A2:** "Gymly" is a working name.
- **Q1 (yours):** First seed city/gym(s)? (Drives §16; e.g., your own gym.)
- **Q2:** Avatar style (initials, generated identicon, or pick-an-icon) for the photo-less profiles?
- **Q3:** Confirm: launch with **template ToS + documented residual risk** (D11) — or invest in lawyer ToS up front?

---

## Appendix A — Research-backed stack (2026)

| Layer | Pick | ~Cost @ small scale |
|---|---|---|
| Framework | React Native + Expo (dev-client, pinned SDK) | $0 (EAS free) |
| Backend | Supabase (Free→Pro) | $0→$25 |
| Activity | react-native-health + react-native-health-connect | $0 |
| Workout video | Bunny.net Stream (`expo-video` + signed URL) | $1–5 |
| Matching/geo | Supabase Postgres + PostGIS (RPC, column-protected) | $0 |
| Gym data | OSM/Overpass seed + Places fallback (capped) | $0 (cache) |
| Chat | Supabase Realtime **Broadcast-after-moderation** | $0 (watch concurrency) |
| Text moderation | regex + OpenAI Moderation + LLM-judge | ~$0 |
| Push | Expo Notifications (+ `device_tokens`) | $0 |
| Analytics/Errors | PostHog (walled) · Sentry (redacted) | $0 |
| Subscriptions (P2) | RevenueCat + IAP (+Stripe web) | $0 (<$2.5k MTR) |
| Photos/verify/CSAM (P2) | selfie-verify + Thorn Safer/PhotoDNA + NCMEC | per-use |
| Nutrition/food-AI/live (P3) | USDA+OFF · Gemini Flash-Lite · Daily | low/usage |
| CMS | Supabase Studio → Directus | $0→~$5–20 |
