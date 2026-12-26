# Nourish Documentation Suite

<p align="center">
  <img src="images/app-icon.png" alt="Nourish custom app icon — warm coral heart with a milk drop, tiny star, and sage leaf on cream background" width="140" />
</p>

Welcome to the complete A-to-Z documentation for **Nourish** (`dev.leoxur.feeder`), a calm, privacy-first, offline-ready baby feeding, nutrition, growth, and immunization companion built with **Expo SDK 58**, **React Native 0.88.2**, **React 19.3.0**, and **TypeScript 6.0.3**.

Nourish works completely locally with **no account or login required** and is designed specifically for parents and caregivers in India (and anywhere in the world) caring for babies from **birth through 4+ years**.

---

## Documentation Index

| Guide | Audience | What You Will Find |
| :--- | :--- | :--- |
| **[User Guide](USER_GUIDE.md)** | New mothers, fathers & caregivers | Friendly, illustrated walkthrough of every screen and tab: Onboarding (8 languages), Guided Tour, Home & 3 AM Mode, Log & Background Timer, 0–4 Yrs Meals & Pantry, Care Assistant & Free Gemini Key, IAP Vaccines, Growth, History, and Backup/Share Summary. |
| **[Deployment Guide](DEPLOYMENT_GUIDE.md)** | Developers & release owners | Complete step-by-step instructions for Local Development, Web PWA on EAS Hosting (plus Safari Add to Home Screen), Standalone Android APK & Google Play Store (`.aab`), iOS Simulator (`Xcode 27.3`), Free USB Sideloading, and Apple App Store (`$99/yr`). |
| **[Audit & Changelog](AUDIT_AND_CHANGELOG.md)** | Engineers, QA & reviewers | Git commit history (`8352140` → `bbebe0a` → `452f05d` → current remediation diff), complete 50-file change inventory, Round 1–3 QA & Theme audit summary (`QA-1..QA-28`, `TH-1..TH-18`), WCAG contrast math table, dependency audit note, verification matrix, and remaining physical-device checks. |

---

## Live Links & Verified Build Status

| Target | Status | Details |
| :--- | :--- | :--- |
| **Production Web PWA** | **LIVE** | [https://feeder.expo.app](https://feeder.expo.app) (EAS Hosting deployment: [https://feeder--h78tkau3wy.expo.app](https://feeder--h78tkau3wy.expo.app)) |
| **Android APK (`preview`)** | **FINISHED** | Build ID: `758520d3-0fee-4da1-8513-62c69ebff51c` — internal installable `.apk` (no Google Play account required) |
| **iOS Simulator (`ios-simulator`)** | **FINISHED** | Build ID: `ce1daac2-70ee-4fd7-97e0-c18f2e5d639d` — simulator bundle ready for macOS + Xcode 27.3 |
| **GitHub Repository** | **Synced Base** | [https://github.com/leoxurDev/feeder](https://github.com/leoxurDev/feeder) — base commit `452f05d` (current QA & theme remediation diff is uncommitted pending human review) |
| **QA Final Verdict** | **`RELEASE_READY`** | Round 3 gate passed (`tsc` 0 errors, `npm test` 19/19 pass, `expo lint` 0 errors/warnings, web/iOS/Android exports pass); see [physical-device checks](AUDIT_AND_CHANGELOG.md#7-physical-device-checks-still-required) before App Store / Play Store submission. |

> [!NOTE]
> **EAS Project Metadata:** `app.json` configures `name: "Nourish"`, `slug: "Feeder"`, `owner: "leoxur"`, `scheme: "feeder"`, `version: "1.0.0"`, `bundleIdentifier` / Android `package`: `dev.leoxur.feeder`, and EAS `projectId: "cfaf0eb1-1c84-45bd-a94b-e0dfe16c014f"`.

---

## Visual Overview

![Architecture Diagram — Not a Screenshot: Nourish App Navigation and Screen Architecture showing Onboarding, 6-Step Guided Tour, 5 Tabs, Stack Routes, and Modal Sheets](images/diagram-app-navigation.png)

*Architecture diagram (not an app screenshot) generated from `src/app/` and `src/screens/`.*

---

## At-a-Glance Capabilities

- **8 App & AI Languages:** English, Tamil, Telugu, Kannada, Malayalam, Hindi, Bengali, and Marathi. (Core tabs, guided tour, and AI responses honor the chosen language; some detailed recipes currently remain in English.)
- **Day & 3 AM Night Modes:** Warm cream daylight palette (`#FFF9F2`) and gentle low-glare plum-dark 3 AM mode (`#171316`) designed for overnight feeds, meeting WCAG AA/AAA text contrast thresholds across semantic tokens.
- **Milk & Newborn Tracking:** Background-safe epoch-based Nursing Timer (`Pause`, `Resume`, side switching, `Confirm Discard`), one-row Diaper bar (`Wet`, `Dirty`, `Both`) with guide link, Manual Feed logger (`Breast`, `Formula`, `Expressed`), and Daily Vitamin D3 / Iron Drops + Mother's Water counter (`0–16` glasses, target `8`).
- **0–4 Years Meal Library:** **52 dishes** across **8 age stages** (`0–6m` through `36–48m`), including **34 vegetarian**, **7 eggetarian**, **11 non-vegetarian**, and **5 postpartum recovery recipes**, with South Indian and North Indian filters, Pantry ingredient sheet, interactive step checklist, epoch cooking timer, expandable 14-row ICMR-NIN nutrient table, and 3-day new-food allergy tracker.
- **33-Dose IAP Immunization Tracker:** Full Indian Academy of Pediatrics (IAP / ACVIP) routine schedule from Birth through 4–6 years with calm `< 30 day` newborn hospital-shot confirmation, DST-safe calendar arithmetic, and batch clinic-visit logging.
- **10 Offline Feeding Guides:** Evidence-based offline articles covering calm feeding setup, travel hygiene, latch and holds, burping, spouted cup and bowl-spoon feeding, milk storage, hunger cues, myths vs. facts, diaper changing (with custom SVG illustration), and urgent red flags.
- **Privacy-First Care Assistant:** Connects directly to your own free Google AI Studio Gemini key (default model `gemini-3.5-flash-lite`), strips baby name/DOB/gender/weight before sending anonymized context, and runs an instant offline **Red-Flag Safety Check** directing parents to emergency services (`108` / `112` in India).
- **Local-First Storage & Widgets:** Uses `expo-sqlite/localStorage` on iOS/Android, `window.localStorage` on Web, `expo-secure-store` for native Gemini API keys, JSON backup/restore (with 5 MB cap, prototype-pollution stripping, and full `vaccineRecords` preservation), formula-safe CSV feed export, and **4 native home-screen widgets** (`NourishDashboard`, `NourishFeed`, `NourishDiapers`, `NourishVaccines`).

---

## Quick Verification Commands

```bash
# Install dependencies (use Expo agent CLI or npm ci to keep lockfile pinned)
npm test              # 19/19 Node built-in unit tests
npx tsc --noEmit      # TypeScript strict check
npx expo lint         # Expo ESLint check
npx expo export -p web # Production web export bundle
```

For full build and publishing workflows, continue to **[DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md)**.

---

## Visual Asset Legend

Files in [`docs/images/`](images/) are explicitly labeled so screenshots, bundled photography, and diagrams are never confused:

| File | Asset Type | Description |
| :--- | :--- | :--- |
| `images/app-icon.png` | Bundled app icon | 1024 × 1024 Nourish app icon (`assets/images/icon.png`) |
| `images/screen-onboarding.png` | **Real live screenshot** | Headless Chrome capture (520 × 920) of Onboarding Step 1 in 3 AM Dark Mode |
| `images/meal-south-veg.jpg` | Bundled meal photo | South Indian vegetarian baby bowl photo |
| `images/meal-nonveg.jpg` | Bundled meal photo | Divided plate with soft protein, boiled egg, carrot coins, and rice |
| `images/meal-puree.jpg` | Bundled meal photo | Smooth two-bowl puree preparation photo |
| `images/meal-finger-food.jpg` | Bundled meal photo | Soft baby-led finger food divided plate photo |
| `images/diagram-app-navigation.png` | **Architecture diagram** | Generated Pillow diagram of routes, tabs, and modals (not a screenshot) |
| `images/diagram-deployment-paths.png` | **Flow diagram** | Generated Pillow diagram of all 5 build/deploy paths (not a screenshot) |
| `images/diagram-qa-loop.png` | **Workflow diagram** | Generated Pillow diagram of the 5-agent QA & release gate (not a screenshot) |

---

*Medical Disclaimer: Nourish is a personal logging and educational tool. It does not provide medical diagnoses, prescribe dosages, or replace your pediatrician. For urgent symptoms, contact your doctor immediately or call **108 / 112** (India) or your local emergency number.*
