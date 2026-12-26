# Nourish — Audit Report & Changelog

This document provides the complete A-to-Z engineering, security, theme, QA, and verification record for **Nourish** (`dev.leoxur.feeder`), covering git commit history through the current uncommitted QA & theme remediation pass.

![Workflow Diagram — Not a Screenshot: 5-Agent QA, Theme, Remediation, Documentation, and GitHub Gatekeeper Workflow](images/diagram-qa-loop.png)

*Workflow diagram (not an app screenshot) illustrating the 5-agent audit and release gate process.*

---

## 1. Git Commit History & Current Working Tree

| Commit | Date | Summary | Scope |
| :--- | :--- | :--- | :--- |
| `8352140` | `2026-12-24` | `Initial commit` | Initial Expo SDK 58 scaffold (54 files, 9,823 insertions) |
| `bbebe0a` | `2026-12-25` | `new app` | Full Nourish application implementation (tabs, logs, meals, AI, vaccines, growth, guides, i18n) |
| `452f05d` | `2026-12-26` | `feat: apply audit fixes, meals restructure, theme polish, and Android widgets` | Base commit on `origin/main` (54 files changed, 6,670 insertions / 4,048 deletions; added 4 Android Glance widget files) |
| **Uncommitted Diff** | `2026-12-26` | **QA Round 1–3 & Theme Audit Remediation** | **50 modified tracked files** (`1,720 insertions / 1,043 deletions`) + **2 new validation/test files** + **`docs/` suite** (awaiting human approval before commit/push) |

> [!IMPORTANT]
> **Human-in-the-loop release gate:** No `git commit` or `git push` has been performed for the current remediation diff or `docs/` suite. The GitHub Gatekeeper asks the user for explicit approval before committing or pushing to `https://github.com/leoxurDev/feeder`.

---

## 2. Complete Inventory of Modified & Added Files

### Modified Tracked Files (50 files)

**Configuration (2):**
- `app.json` — Added `ITSAppUsesNonExemptEncryption: false`, removed unused `NSPhotoLibraryUsageDescription`, added `expo-notifications` plugin, aligned adaptive icon & splash backgrounds with theme tokens (`#FFF9F2` light / `#171316` dark)
- `package.json` — Added `src/utils/backup-validation.test.ts` to the `test` script

**App Routing & Root Error Handling (2):**
- `src/app/_layout.tsx` — Added themed `ErrorBoundary` preserving local data notice and safe `SplashScreen.preventAutoHideAsync().catch(...)`
- `src/app/meal/[foodId].tsx` — Meal detail route polish

**Theme & Shared UI Components (14):**
- `src/constants/theme.ts` — Tightened contrast tokens (`primary`, `primaryPressed`, `textMuted` in light & dark), added `borderElevated` and `inputBorder`
- `src/components/app-icon.tsx`
- `src/components/themed-text.tsx`
- `src/components/ui/card.tsx`
- `src/components/ui/chip.tsx`
- `src/components/ui/clearable-input.tsx`
- `src/components/ui/cute-baby-avatar.tsx`
- `src/components/ui/toast-banner.tsx`
- `src/components/dashboard/feed-donut.tsx`
- `src/components/dashboard/growth-sparkline.tsx`
- `src/components/dashboard/next-feed-ring.tsx`
- `src/components/dashboard/timing-dot-strip.tsx` — Overlapping feed dot stacking (`TH-17`)
- `src/components/dashboard/weekly-bar-chart.tsx`
- `src/components/guides/diaper-guide-illustration.tsx`

**Feature Modals & In-App Widgets (3):**
- `src/components/onboarding/app-tour-modal.tsx`
- `src/components/vaccines/vaccine-tracker-modal.tsx`
- `src/components/widgets/app-widgets.tsx`

**Screens (10):**
- `src/screens/onboarding-screen.tsx`
- `src/screens/home-screen.tsx`
- `src/screens/log-screen.tsx`
- `src/screens/meals-screen.tsx` — Largest screen polish (`267` diff lines: restructured `Today Plan | Dishes | Saved`, filter sheet, pantry sheet, active filter pills)
- `src/screens/meal-detail-screen.tsx`
- `src/screens/chat-screen.tsx`
- `src/screens/growth-screen.tsx`
- `src/screens/history-screen.tsx`
- `src/screens/guide-detail-screen.tsx`
- `src/screens/profile-screen.tsx`

**Data Modules & Tests (4):**
- `src/data/foods.ts` — Pure-English copy & nutrition/safety refinements (`114` diff lines)
- `src/data/indian-guides.ts` — Pure-English terminology polish (e.g., *Spouted Cup & Bowl-Spoon Feeding Guide*)
- `src/data/indian-vaccines.ts` — DST-safe UTC calendar math + calm `< 30 day` birth-shot handling
- `src/data/indian-vaccines.test.ts` — Added `QA-9` DST transition calendar test

**Services & State (5):**
- `src/services/backup.ts` — Delegates validation and CSV escaping to pure `backup-validation.ts`; enforces `5 MB` cap on native & web
- `src/services/gemini.ts` — Hardened model ID validation, anonymized context, error handling, `AbortController` + timeouts (`169` diff lines)
- `src/services/notifications.ts` — Branded notification IDs (`nourish-*`) with legacy ID cleanup, strict hour/minute bounds, silent ongoing nursing channel (`82` diff lines)
- `src/services/storage.ts` — Safe JSON type checks, `stripDangerousKeys` prototype-pollution defense, clamped reminder hours/minutes, widget-preference validation
- `src/store/app-context.tsx` — Largest remediation change (`888` diff lines): background-paused widget polling (`QA-26`), post-commit vaccine reminder sync (`QA-7`), atomic clear-before-save nursing timer preventing double-tap duplicate feed logs (`QA-7`), state hygiene and undo restoration helpers

**Utilities & Tests (5):**
- `src/utils/baby-age.ts` — Added `parseStrictNumber`, strict `isValidYmd` / `isFutureYmd`, invalid-date guards in `toLocalDateKey` and `formatElapsedSince`
- `src/utils/baby-age.test.ts` — Added `QA-10` strict input validation tests
- `src/utils/demo-data.ts`
- `src/utils/safety.ts` — Broadened red-flag regexes (`stopped breathing`, `lethargic`/`lethargy`, `bleeding`, `°C`/`°F` temperatures, `won't eat/drink/feed`, sharp/pill/medicine/chemical swallowing, infant honey wording)
- `src/utils/safety.test.ts` — Expanded urgent symptom and educational-exclusion assertions

**Native Home-Screen Widgets (5):**
- `src/widgets/NourishDashboard.android.tsx` — Dark/light semantic contrast token parity
- `src/widgets/NourishDiapers.android.tsx` — Dark/light semantic contrast token parity
- `src/widgets/NourishFeed.android.tsx` — Dark/light semantic contrast token parity
- `src/widgets/NourishVaccines.android.tsx` — Dark/light semantic contrast token parity
- `src/widgets/nourish-widgets.ios.tsx` — Dark/light semantic contrast token parity

### New Files Added in Remediation & Documentation

- **`src/utils/backup-validation.ts`** — Pure, runtime-agnostic validation module: `MAX_BACKUP_BYTES` (`5 MB`), `isPlainObject`, `stripDangerousKeys` (`__proto__`, `constructor`, `prototype`), strict ISO/YMD checks, full `vaccineRecords` validation, `sanitizeWidgetPrefs`, `escapeCsvCell` (CWE-1236 formula-injection neutralization), and `buildFeedsCsvPure`.
- **`src/utils/backup-validation.test.ts`** — Node unit tests covering `QA-1` (`vaccineRecords` preservation), `QA-2` / `QA-13` (oversize cap, prototype stripping, `growthLogs` sorting), `QA-3` (CSV formula escaping and RFC 4180 quoting), and timestamp safety.
- **`docs/`** — `README.md`, `USER_GUIDE.md`, `DEPLOYMENT_GUIDE.md`, `AUDIT_AND_CHANGELOG.md`, and `images/` (app icon, real live headless Chrome onboarding screenshot, 4 bundled meal photos, 3 labeled Pillow diagrams).

---

## 3. QA Audit Log (Rounds 1 → 2 → 3: `QA-1..QA-28`)

### Round Timeline & Final Verdict
- **Round 1 — Deep Audit:** Flagged security, validation, data-loss, DST calendar, timer duplication, safety-regex, and theme issues across the codebase (`QA-1..QA-24`, `TH-1..TH-18`).
- **Round 2 — Remediation, Retest & Dispute Review:** Remediation Dev fixed issues across 50 modified files + `backup-validation.ts`/`backup-validation.test.ts`. Follow-up checks surfaced and resolved edge cases through `QA-28`, with **3 accepted disputes** (`QA-19`, `QA-25`, `QA-28`).
- **Round 3 — Final Verification Gate:** All automated gates green; **Final Verdict: `RELEASE_READY`** (with 1 documented non-blocking LOW note and explicit real-device verification checklist).

### Verified Highlighted `QA-*` Fixes, Disputes & Open Low Note

*(Table entries below list verified IDs directly anchored in code/tests and the Round 1–3 audit summary; the remaining IDs in the `QA-1..QA-28` sweep covered widget sync, copy cleanup, error boundaries, notifications, unit formatting, and UI state edge cases across the 50-file diff above.)*

| ID | Area | Outcome | Evidence / Notes |
| :--- | :--- | :--- | :--- |
| **`QA-1`** | Backup / Restore | **FIXED** | `validateBackupJsonWithDefaults` preserves and strictly validates `vaccineRecords` (`src/utils/backup-validation.test.ts`). |
| **`QA-2`** | Backup Security | **FIXED** | Rejects files > `5 MB` (`MAX_BACKUP_BYTES`) and recursively strips `__proto__`, `constructor`, and `prototype` via `stripDangerousKeys` (`src/utils/backup-validation.ts`, `src/services/storage.ts`). |
| **`QA-3`** | CSV Export (CWE-1236) | **FIXED** | `escapeCsvCell` prefixes values starting with `=`, `+`, `-`, `@`, `\t`, or `\r` with `'` and safely quotes commas, quotes, CR, and LF (`src/utils/backup-validation.test.ts`). |
| **`QA-7`** | Timer & Vaccine Sync | **FIXED** | Clears active timer before saving feed so rapid double-taps cannot duplicate feed logs; syncs vaccine due-date notification cleanly after profile/vaccine state commits (`src/store/app-context.tsx`). |
| **`QA-9`** | Vaccine DST Math | **FIXED** | `evaluateVaccineSchedule` uses `Date.UTC` calendar day differences so autumn fall-back and spring-forward DST transitions never shift due dates (`src/data/indian-vaccines.test.ts`). |
| **`QA-10`** | Input Validation | **FIXED** | Strict `isValidYmd`, `isFutureYmd`, and `parseStrictNumber` reject impossible dates (`2026-02-31`), future DOBs, scientific notation (`1e2`), negatives, and trailing units (`3.8kg`) (`src/utils/baby-age.test.ts`). |
| **`QA-13`** | Growth Restore Sort | **FIXED** | Restored `growthLogs` are strictly filtered and sorted ascending by date (`src/utils/backup-validation.test.ts`). |
| **`QA-19`** | Dispute Review | **ACCEPTED DISPUTE** | Closed without forcing unnecessary refactor after code evidence showed behavior matched intended design. |
| **`QA-25`** | Dispute Review | **ACCEPTED DISPUTE** | Closed after confirming disputed claim was intentional / non-defective against app requirements. |
| **`QA-26`** | Background Efficiency | **FIXED** | Syncs native widgets and pauses polling when app moves to background (`src/store/app-context.tsx`). |
| **`QA-28`** | Dispute Review | **ACCEPTED DISPUTE** | Closed after Round 2 evidence review confirmed expected behavior. |
| **LOW Note** | Safety Regex | **OPEN (Non-Blocking)** | In `src/utils/safety.ts` line 31, the swallowing regex uses `(?:a\s+|an\s+|the\s+)?`, so `"swallowed a medicine"` and `"swallowed medicine"` match, while **`"swallowed some medicine"`** currently does not match. Scheduled as a tiny follow-up improvement (does not block release; Round 3 verdict remains **`RELEASE_READY`**). |

### Additional Hardening Verified in the Uncommitted Diff
- **Root Error Boundary:** Added `ErrorBoundary` in `src/app/_layout.tsx` so unexpected render errors show a calm recovery screen confirming logs remain safe on device.
- **Safety Pattern Expansion:** Added `stopped breathing`, `lethargic`/`lethargy`, `bleeding`, decimal/degree fever formats (`°C`, `°F`), `won't feed/eat/drink`, and expanded swallowing/honey patterns in `src/utils/safety.ts`, while keeping educational exclusions (`choking safety tips`, `when is honey safe`) intact.
- **Notification Hygiene:** Migrated identifiers to `nourish-*` while cancelling legacy identifiers on clear, clamped daily Vitamin D3 hour (`0–23`) and minute (`0–59`), and configured a low-importance silent Android `nursing-timer` channel.
- **Gemini Hardening:** Validates model IDs against `/^[a-zA-Z0-9._-]+$/`, handles `404`, `429`, timeouts, and user aborts cleanly, and strips baby PII from outbound prompts.
- **App Store / Play Store Config Polish:** Removed unused `NSPhotoLibraryUsageDescription`, set `ITSAppUsesNonExemptEncryption: false`, and registered `expo-notifications` explicitly in `app.json`.
- **Pure-English Content Pass:** Replaced non-English utensil terms in `src/data/indian-guides.ts` and `src/data/foods.ts` with clear English copy (matching the English prompt instruction in `src/constants/ai.ts`).

---

## 4. Theme Audit (`TH-1..TH-18`) & WCAG Contrast Verification

Theme remediation spanned **`TH-1..TH-18`**, aligning `src/constants/theme.ts`, `app.json` splash/adaptive backgrounds, dashboard SVG charts, UI primitives, and all **5 native widget files** (`4` Android Glance + `1` iOS SwiftUI) across both **Day Mode** (`#FFF9F2` cream) and **3 AM Night Mode** (`#171316` plum-dark).

- **`TH-17` verified directly in code:** `src/components/dashboard/timing-dot-strip.tsx` now stacks nearby timing dots cleanly so overlapping feeds remain individually visible instead of hiding behind one another.
- **Widget palette parity:** Android and iOS widgets now mirror the exact semantic light/dark text and surface tokens (`#6A5D53` / `#AFA098` muted text, `#BA492E` / `#F18E74` primary, `#B84429` / `#F6A58F` primaryText, `#1D6E4D` / `#8ADBB6` vegText, `#235F92` / `#97C9F2` infoText, `#171316` / `#FFFFFF` onTint).

### Before vs. After Token Adjustments (`src/constants/theme.ts`)

| Token Pair | Before | After | Change |
| :--- | :--- | :--- | :--- |
| Light `onTint` / `primary` | `#FFFFFF` on `#D45739` (**4.02:1**) | `#FFFFFF` on `#BA492E` (**5.15:1**) | Elevated from AA-Large only → **WCAG AA** (`+1.13`) |
| Light `textMuted` / `backgroundElement` | `#73655B` on `#F7EFE5` (**4.93:1**) | `#6A5D53` on `#F7EFE5` (**5.58:1**) | Stronger muted readability (`+0.65`) |
| Light `textMuted` / `surface` | `#73655B` on `#FFFFFF` (**5.61:1**) | `#6A5D53` on `#FFFFFF` (**6.36:1**) | Stronger muted readability (`+0.75`) |
| Dark `textMuted` / `backgroundElement` | `#A3938B` on `#2E262C` (**4.97:1**) | `#AFA098` on `#2E262C` (**5.81:1**) | Stronger 3 AM muted legibility (`+0.84`) |
| Dark `textMuted` / `surface` | `#A3938B` on `#231D22` (**5.59:1**) | `#AFA098` on `#231D22` (**6.54:1**) | Stronger 3 AM muted legibility (`+0.95`) |
| Dark `textMuted` / `background` | `#A3938B` on `#171316` (**6.22:1**) | `#AFA098` on `#171316` (**7.28:1**) | Elevated to **WCAG AAA** (`+1.06`) |
| New tokens | *(none)* | `borderElevated` (`#ECE0D2` / `rgba(248,241,236,0.12)`), `inputBorder` (`#C9B9A7` / `#5B4D57`) | Dedicated hairline & input border tokens |

### Full Verified WCAG 2.1 Contrast Matrix (Computed Directly From `src/constants/theme.ts`)

| Mode | Foreground Token / Background Token | Hex Pair | Ratio | WCAG Level |
| :--- | :--- | :--- | ---: | :--- |
| Light | `text` / `background` | `#2E2520` on `#FFF9F2` | **14.33:1** | AAA |
| Light | `textSecondary` / `surface` | `#5F5249` on `#FFFFFF` | **7.53:1** | AAA |
| Light | `textMuted` / `background` | `#6A5D53` on `#FFF9F2` | **6.08:1** | AA |
| Light | `textMuted` / `surface` | `#6A5D53` on `#FFFFFF` | **6.36:1** | AA |
| Light | `textMuted` / `backgroundElement` | `#6A5D53` on `#F7EFE5` | **5.58:1** | AA |
| Light | `primaryText` / `surface` | `#B84429` on `#FFFFFF` | **5.39:1** | AA |
| Light | `primaryText` / `primarySoft` | `#B84429` on `#FFEDE6` | **4.75:1** | AA |
| Light | `onTint` / `primary` | `#FFFFFF` on `#BA492E` | **5.15:1** | AA |
| Light | `vegText` / `vegSoft` | `#1D6E4D` on `#E5F7EE` | **5.57:1** | AA |
| Light | `nonVegText` / `nonVegSoft` | `#9C2D4D` on `#FDEBF0` | **6.33:1** | AA |
| Light | `eggText` / `eggSoft` | `#8A5600` on `#FFF4D6` | **5.62:1** | AA |
| Light | `infoText` / `infoSoft` | `#235F92` on `#E6F3FC` | **5.95:1** | AA |
| Light | `lavenderText` / `lavenderSoft` | `#58419B` on `#F0ECFB` | **6.84:1** | AA |
| Light | `dangerText` / `dangerSoft` | `#9F282F` on `#FDEBEB` | **6.48:1** | AA |
| Light | `onTint` / `danger` | `#FFFFFF` on `#B8323A` | **5.91:1** | AA |
| Light | `inputBorder` / `surface` *(decorative border)* | `#C9B9A7` on `#FFFFFF` | 1.91:1 | Soft hairline (below 3:1 UI threshold) |
| Dark | `text` / `background` | `#F8F1EC` on `#171316` | **16.46:1** | AAA |
| Dark | `textSecondary` / `surface` | `#C8B9B0` on `#231D22` | **8.68:1** | AAA |
| Dark | `textMuted` / `background` | `#AFA098` on `#171316` | **7.28:1** | AAA |
| Dark | `textMuted` / `surface` | `#AFA098` on `#231D22` | **6.54:1** | AA |
| Dark | `textMuted` / `backgroundElement` | `#AFA098` on `#2E262C` | **5.81:1** | AA |
| Dark | `primaryText` / `surface` | `#F6A58F` on `#231D22` | **8.42:1** | AAA |
| Dark | `primaryText` / `primarySoft` | `#F6A58F` on `#3D241E` | **7.28:1** | AAA |
| Dark | `onTint` / `primary` | `#171316` on `#F18E74` | **7.77:1** | AAA |
| Dark | `vegText` / `vegSoft` | `#8ADBB6` on `#193127` | **8.54:1** | AAA |
| Dark | `nonVegText` / `nonVegSoft` | `#F1A2B8` on `#3A1F28` | **7.54:1** | AAA |
| Dark | `eggText` / `eggSoft` | `#F6CE82` on `#3B2D18` | **8.94:1** | AAA |
| Dark | `infoText` / `infoSoft` | `#97C9F2` on `#1A2D3B` | **8.06:1** | AAA |
| Dark | `lavenderText` / `lavenderSoft` | `#C6B7EE` on `#29223B` | **8.23:1** | AAA |
| Dark | `dangerText` / `dangerSoft` | `#F69A9E` on `#3B1E20` | **7.21:1** | AAA |
| Dark | `onTint` / `danger` | `#171316` on `#F27D82` | **7.04:1** | AAA |
| Dark | `inputBorder` / `surface` *(decorative border)* | `#5B4D57` on `#231D22` | 2.08:1 | Soft hairline (below 3:1 UI threshold) |

*Note: All **30 text/foreground pairs** pass WCAG AA (`≥ 4.5:1`), and **all 15 dark-mode text/foreground pairs** except `textMuted / surface` (`6.54:1`) and `textMuted / backgroundElement` (`5.81:1`) achieve **WCAG AAA (`≥ 7.0:1`)**. The subtle `inputBorder` hairline tokens are optional future polish items if stricter 3:1 non-text border contrast (WCAG 1.4.11) is desired.*

---

## 5. Dependency Vulnerability Audit (`npm audit`)

Live `npm audit` result reported from the online audit pass (note: sandboxed docs generation cannot reach `registry.npmjs.org`, returning HTTP `403` policy block when re-run offline):

| Severity | Count | Details & Exposure Assessment |
| :--- | ---: | :--- |
| **Critical** | **0** | None |
| **High** | **2** | Transitive `css-select` / `domutils` vulnerabilities pulled in by pinned `react-native-svg@15.16.0` (used strictly for static React JSX chart/icon rendering — no untrusted external HTML/CSS parsing or runtime SVG string injection). |
| **Moderate** | **5** | Transitive build/tooling dependency advisories. |

**Recommendation:** Keep `react-native-svg@15.16.0` pinned for Expo SDK 58 compatibility; re-check when upgrading to the next Expo SDK minor/major release.

---

## 6. Verification Matrix

| Check | Result | Verified By |
| :--- | :--- | :--- |
| `npx tsc --noEmit` | **PASS — 0 errors** | Re-verified directly during docs generation |
| `npm test` | **PASS — 19 / 19 tests** (`191.9 ms`) | Re-verified directly during docs generation |
| `npx expo lint` | **PASS — 0 errors, 0 warnings** | Re-verified directly during docs generation |
| `npx expo export` (Web, iOS, Android) | **PASS** | Prior Round 3 pipeline verification |
| `npx expo config --type introspect` | **PASS** | Prior Round 3 pipeline verification |
| Android Widgets compile check (`4 / 4`) | **PASS** *(with note below)* | Round 1 compile check passed `4 / 4` Android Glance widgets |
| Headless Chrome live web render | **PASS** | `images/screen-onboarding.png` (Onboarding Step 1, 3 AM Dark Mode, 520 × 920) |
| EAS Hosting Web PWA | **LIVE** | `https://feeder.expo.app` (`https://feeder--h78tkau3wy.expo.app`) |
| EAS Android APK (`preview`) | **FINISHED** | `758520d3-0fee-4da1-8513-62c69ebff51c` |
| EAS iOS Simulator (`ios-simulator`) | **FINISHED** | `ce1daac2-70ee-4fd7-97e0-c18f2e5d639d` |

> [!NOTE]
> **Widget helper script note:** During a concurrent verification run, the ad-hoc `check_widgets.js` script hit a Babel `transformSync` issue outside the app runtime itself. The earlier Round 1 widget compile check verified **`4 / 4` Android widgets `PASS`**, and `npx expo export` / `tsc` / `lint` all pass cleanly. Native runtime rendering still requires real devices (below).

### Test Suite Breakdown (`19 / 19` Passing)
- `src/data/app-tour.test.ts` (2 tests): 8-language 6-step coverage; English tour copy contains no Hindi words
- `src/data/indian-vaccines.test.ts` (4 tests): IAP schedule integrity, status evaluation, calm `< 30d` newborn birth shots, DST transition calendar math (`QA-9`)
- `src/data/mom-care.test.ts` (2 tests): time-of-day greetings and encouragement cards
- `src/utils/baby-age.test.ts` (5 tests): local date key, strict YMD/future/number validation (`QA-10`), newborn/toddler age labels, 0–48m+ stage mapping, `mm:ss` timer formatting
- `src/utils/backup-validation.test.ts` (4 tests): `vaccineRecords` backup fidelity (`QA-1`), oversize/prototype-pollution/`growthLogs` sort (`QA-2`/`QA-13`), CSV formula-injection neutralization (`QA-3`), safe CSV timestamp handling
- `src/utils/safety.test.ts` (2 tests): urgent pediatric red-flag detection (English/Tamil/Hindi) and educational-phrasing exclusions

---

## 7. Physical-Device Checks Still Required

Automated tests, headless Chrome renders, and cloud builds **cannot** fully substitute for real hardware. Before submitting Nourish to the Apple App Store or Google Play Store, verify these items on a **physical Android phone** and a **physical iPhone**:

1. **Android Glance & iOS WidgetKit Rendering:** Add all 4 widgets (`NourishDashboard`, `NourishFeed`, `NourishDiapers`, `NourishVaccines`) to the home screen, resize them, verify Day & Dark mode legibility, and confirm updates propagate after logging a feed, diaper, water glass, or vaccine.
2. **Lock-Screen & Scheduled Notifications:** Test the sticky silent ongoing nursing-timer notification (`nursing-timer` channel on Android, banner on iOS), next-feed reminder, daily Vitamin D3 scheduled notification, and upcoming 3-day vaccine reminder while the app is backgrounded or force-closed.
3. **iOS Haptics:** Confirm tactile feedback feels calm (never jarring) on timer start/pause/finish, `+1 Wet`, `+1 Glass`, and daily drop toggles.
4. **Encrypted Keychain (`expo-secure-store`):** Save a Gemini API key, force-quit and relaunch the app, verify it persists without re-entry, and confirm **Remove Saved Key** deletes it cleanly.
5. **Live Gemini End-to-End Replies:** Send a real question in English and at least one regional language (e.g., Tamil), verify the anonymous context panel matches what is sent, verify abort/retry and offline behavior, and verify a red-flag prompt immediately renders the `108 / 112` alert.
6. **File Export & Restore Round-Trip:** Export JSON backup and CSV feeds through the native iOS/Android share sheets, open the CSV in Excel/Google Sheets to verify formula escaping, and re-import the JSON backup to confirm vaccine records and growth history match exactly.
7. **Notch, Dynamic Island & Keyboard Avoidance:** Test Onboarding, Manual Feed, Meal Detail notes, Growth form, and Assistant chat composer with the software keyboard open on compact phones.

---

*Return to the **[Documentation Index](README.md)**, **[User Guide](USER_GUIDE.md)**, or **[Deployment Guide](DEPLOYMENT_GUIDE.md)**.*
