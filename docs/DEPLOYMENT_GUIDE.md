# Nourish — A-to-Z Deployment Guide

This guide covers every verified way to run, test, build, and ship **Nourish** (`dev.leoxur.feeder`, Expo SDK 58, React Native 0.88.2).

![Flow Diagram — Not a Screenshot: Nourish Build and Deployment Paths across Web PWA, Android APK, Google Play Store, iOS Simulator, Free USB Sideload, and Apple App Store](images/diagram-deployment-paths.png)

*Flow diagram (not an app screenshot) illustrating all five supported deployment paths.*

---

## Quick Comparison of Deployment Options

| Option | Cost | Account Required | Current Status | Native Widgets & Notifications | Best For |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Local Dev (Web / Expo Go)** | Free | None | Ready | Partial (Expo Go omits custom widgets) | Daily coding & quick previews |
| **2. Web PWA (EAS Hosting)** | Free | Expo account | **LIVE** (`https://feeder.expo.app`) | No (browser `localStorage`, web fallback) | Instant sharing & iPhone Safari home screen |
| **3. Android `.apk` (`preview`)** | Free | Expo account | **FINISHED** (`758520d3...`) | **Yes** (Glance widgets, notifications, SecureStore) | Direct Android install for family/testers |
| **4. Google Play Store (`.aab`)** | **$25 one-time** | Google Play Console | Ready to build | **Yes** | Public or closed-test Android rollout |
| **5. iOS Simulator (macOS)** | Free | Apple ID optional | **FINISHED** (`ce1daac2...`) | Partial (no real push/haptics) | Local iOS testing on Mac (`Xcode 27.3`) |
| **6. Free iPhone USB Sideload** | Free | Free Apple ID + Xcode | Ready | Yes (subject to personal team limits) | Testing on 1 iPhone (expires every **7 days**) |
| **7. Apple App Store / TestFlight** | **$99/year** | Apple Developer Program | Config ready | **Yes** (WidgetKit + TestFlight) | Long-term iPhone install & public release |

---

## Prerequisites & Project Metadata

Check these verified values from [`../app.json`](../app.json), [`../eas.json`](../eas.json), and [`../package.json`](../package.json):

- **App Name:** `Nourish`
- **Expo Slug / Owner:** `Feeder` / `leoxur`
- **EAS Project ID:** `cfaf0eb1-1c84-45bd-a94b-e0dfe16c014f`
- **iOS Bundle Identifier / Android Package:** `dev.leoxur.feeder`
- **Deep Link Scheme:** `feeder://`
- **App Version:** `1.0.0` (`eas.json` sets `appVersionSource: "remote"` and `autoIncrement: true` for production builds)
- **Continuous Native Generation (CNG):** Neither `ios/` nor `android/` is committed — native projects are generated cleanly from `app.json` and config plugins (`expo-router`, `expo-splash-screen`, `expo-notifications`, `expo-secure-store`, `expo-sqlite`, `expo-sharing`, `expo-widgets`).
- **EAS CLI:** Invoke as `npx --yes eas-cli@latest <command>` (never assume a global `eas` install).

---

## 1. Local Development (Web, Expo Go & Quality Gates)

### Start the App Locally
```bash
# Install dependencies matching the committed lockfile
npm ci

# Web preview (instant reload, uses native window.localStorage)
npx expo start --web

# Phone preview in Expo Go (scan QR code)
npx expo start

# Platform helpers defined in package.json
npm run android
npm run ios
npm run web
```

> [!NOTE]
> **Expo Go limitation:** Expo Go only includes its bundled native modules. Because Nourish uses **`expo-widgets`** (`enableAndroid: true` with 4 home-screen widgets), native home-screen widgets and full notification channels require an **EAS development build**, **`preview` APK**, **`ios-simulator` build**, or **production store build** — not Expo Go.

### Optional Local Environment Variable
You can supply a fallback Gemini key locally in `.env` (never commit `.env` to git!):

```bash
# Copy example template (only for local dev; users enter their own key in Baby Settings)
cp .env.example .env
# Add: EXPO_PUBLIC_GEMINI_API_KEY=AIza...
```

> [!WARNING]
> **Security:** Never embed a personal paid `EXPO_PUBLIC_GEMINI_API_KEY` into a public web or store release bundle — any `EXPO_PUBLIC_*` value is bundled client-side and readable by users. Nourish is designed so each parent pastes their own free Google AI Studio key in **Baby → Settings → AI Assistant Setup**.

### Pre-Deploy Verification Gate
Run these checks before every build or deploy:

```bash
npx tsc --noEmit       # Strict TypeScript check (must exit 0)
npm test               # 19/19 Node unit tests (dates, safety, backup, CSV, tour, vaccines)
npx expo lint          # Expo ESLint check (must exit 0, 0 warnings)
npx expo config --type introspect   # Verify resolved CNG app config & plugins
```

---

## 2. Web PWA on EAS Hosting (LIVE Now)

Nourish's web target (`web.output: "server"` in `app.json`) is live on **EAS Hosting**:

- **Production URL:** [https://feeder.expo.app](https://feeder.expo.app)
- **Latest Verified Deployment URL:** [https://feeder--h78tkau3wy.expo.app](https://feeder--h78tkau3wy.expo.app)

### Export & Deploy Steps
```bash
# 1. Verify you are logged into Expo
npx --yes eas-cli@latest whoami

# 2. Export production web bundle to dist/
npx expo export -p web

# 3. Publish a preview URL first (optional)
npx --yes eas-cli@latest deploy

# 4. Promote to production (https://feeder.expo.app)
npx --yes eas-cli@latest deploy --prod
```

*(Because `src/services/install-local-storage.web.ts` is a no-op, the web build skips the `expo-sqlite` WASM worker and uses browser `window.localStorage` directly for fast startup.)*

### Installing on an iPhone Without the App Store (Safari → Add to Home Screen)
1. Open **[https://feeder.expo.app](https://feeder.expo.app)** in **Safari** on your iPhone.
2. Tap the **Share** icon (square with upward arrow) at the bottom of Safari.
3. Scroll down and tap **Add to Home Screen**.
4. Keep the name **Nourish** and tap **Add**.
5. Launch **Nourish** from your home screen — it opens cleanly in app-like view with your custom coral heart icon.

### Web / PWA Trade-Offs (Be Honest With Users)
- **Storage (`localStorage`):** All logs and your optional Gemini API key live in browser `window.localStorage` (not encrypted `expo-secure-store`). Clearing Safari website data erases local logs — encourage parents to export a JSON backup from **Baby → Settings** periodically.
- **No Native Features on Web:** No iOS/Android home-screen widgets, no scheduled local feed/Vitamin D3/vaccine push notifications, no sticky ongoing nursing notification, and no iOS haptics.
- **Shared Devices:** Never enter a personal Gemini API key on a shared/public browser.

---

## 3. Standalone Android APK (Internal) & Google Play Store (`.aab`)

### A. Free Standalone Android `.apk` (`preview` profile)
Ideal for sharing Nourish directly with family members or testing on real Android phones with **zero Google Play fee**.

- **Verified Build ID:** `758520d3-0fee-4da1-8513-62c69ebff51c`
- **Status:** `FINISHED` (`preview` profile, internal `.apk`)

Build a new `.apk` whenever code changes:

```bash
npx --yes eas-cli@latest build -p android --profile preview
```

How to install on Android:
1. Open the build download link from Expo on the Android phone (or download the `.apk` file and transfer it).
2. Allow **"Install unknown apps"** for your browser or Files app if prompted.
3. Tap **Install** and open **Nourish**.
4. Long-press the home screen → **Widgets** → **Nourish** to test the **4 Android Glance widgets** (`Nourish All-in-One`, `Next Feed & Timer`, `Diapers & Mom Water`, `Vaccine Due Alerts`).

*(For a custom dev client with hot reload instead of a standalone APK, use `--profile development`.)*

### B. Google Play Store Release (`.aab`, `$25` One-Time Fee)
1. **Create a Google Play Developer Account** at [Google Play Console](https://play.google.com/console) (`$25` one-time registration fee).
2. **Create the app** with package name `dev.leoxur.feeder` and name **Nourish**.
3. **Build the signed Android App Bundle (`.aab`)** using EAS (`production` profile auto-increments `versionCode` remotely):
   ```bash
   npx --yes eas-cli@latest build -p android --profile production
   ```
   *(Let EAS generate and securely store your Android upload keystore automatically.)*
4. **Submit via EAS Submit** (note `eas.json` defaults to `"track": "internal"`):
   ```bash
   npx --yes eas-cli@latest submit -p android --profile production
   ```
   *(Requires a Google Play Service Account JSON key uploaded or configured during `eas submit`.)*
5. **Recommended Play Store Rollout Tracks:**
   - **Internal testing:** instant rollout to up to 100 testers (verify Glance widgets, notifications, backup export/import, and Gemini chat on real hardware).
   - **Closed testing:** required for new personal Play accounts before production access.
   - **Production:** complete Data Safety form (declare **no data collected on Nourish servers**; user-supplied Gemini API calls go directly from device to Google AI Studio), upload store screenshots + privacy policy URL, and submit for review.

---

## 4. iOS Simulator (macOS + Xcode 27.3)

- **Verified Build ID:** `ce1daac2-70ee-4fd7-97e0-c18f2e5d639d`
- **Status:** `FINISHED` (`ios-simulator` profile in [`../eas.json`](../eas.json))

### Local Mac Setup
1. Install or update **Xcode 27.3** from the Mac App Store or Apple Developer downloads.
2. Point macOS developer tools to Xcode:
   ```bash
   sudo xcode-select -s /Applications/Xcode.app/Contents/Developer
   sudo xcodebuild -runFirstLaunch
   ```
3. **Check free disk space first!** An iOS Simulator runtime download requires roughly **~20 GB of free disk space** (Xcode + runtime + extracted archive). Confirm space with `df -h /` before downloading.
4. Download the iOS Simulator runtime inside **Xcode → Settings → Components** (or `xcodebuild -downloadPlatform iOS`).

### Run the Verified Simulator Build
```bash
# Run the latest finished simulator build (or specify --id)
npx --yes eas-cli@latest build:run -p ios --id ce1daac2-70ee-4fd7-97e0-c18f2e5d639d

# Or trigger a brand-new simulator build after code edits
npx --yes eas-cli@latest build -p ios --profile ios-simulator
```

---

## 5. Physical iPhone: Free USB Sideloading vs. Apple App Store (`$99/yr`)

### Option A — Free Personal iPhone USB Sideloading (7-Day Expiry)
Best for quick personal testing on one iPhone without paying `$99/yr`:
1. Generate the native `ios/` project locally on macOS (note: never commit generated `ios/` to git since Nourish uses CNG!):
   ```bash
   npx expo prebuild -p ios --clean
   ```
   *(If you later need to return to pure CNG, remove `ios/` locally.)*
2. Open `ios/*.xcworkspace` in **Xcode 27.3**.
3. Connect your iPhone via USB, unlock it, and enable **Developer Mode** on the iPhone (**Settings → Privacy & Security → Developer Mode**).
4. In Xcode → **Signing & Capabilities**, sign in with your free Apple ID and select your **Personal Team**.
   - Note: Personal Teams often cannot enable **App Groups** (`group.dev.leoxur.feeder`) required for WidgetKit data sharing — you may need to test the main app without the `ExpoWidgetsTarget` extension or use a unique bundle ID suffix.
5. Press **Run** (`⌘R`). On the iPhone, trust the developer profile under **Settings → General → VPN & Device Management**.
6. **Limitation:** Free personal provisioning profiles expire every **7 days** (re-plug and press Run in Xcode to renew).

### Option B — Apple App Store & TestFlight (`$99/year`)
Recommended for permanent installs for mothers/family (TestFlight lasts 90 days per build; App Store is permanent) and full **WidgetKit** support.

#### Pre-Configured Readiness in [`../app.json`](../app.json)
- `ios.bundleIdentifier`: **`dev.leoxur.feeder`**
- `ios.infoPlist.ITSAppUsesNonExemptEncryption`: **`false`** — skips repeated App Store Connect export-compliance prompts on every build!
- **`NSPhotoLibraryUsageDescription` removed** — eliminates unnecessary permission rejection risk since Nourish does not request photo-library access.
- **`expo-widgets` plugin configured** — provisions the WidgetKit extension target (`ExpoWidgetsTarget`) and shared App Group (`group.dev.leoxur.feeder`) during EAS cloud build/prebuild for all 4 widgets (`NourishDashboard`, `NourishFeed`, `NourishDiapers`, `NourishVaccines`).

#### Step-by-Step Build & Submit
1. Enroll in the [Apple Developer Program](https://developer.apple.com/programs/) (**`$99/year`**).
2. Build for production via EAS (EAS guides you through Apple login, signing certificates, provisioning profiles for both `dev.leoxur.feeder` and `ExpoWidgetsTarget`, and the App Group `group.dev.leoxur.feeder`):
   ```bash
   npx --yes eas-cli@latest build -p ios --profile production
   ```
3. Submit directly to **App Store Connect / TestFlight**:
   ```bash
   npx --yes eas-cli@latest submit -p ios --profile production
   ```
4. **TestFlight Verification:** Install via the TestFlight app on a real iPhone and test every item in the [physical-device checklist](AUDIT_AND_CHANGELOG.md#7-physical-device-checks-still-required).
5. **App Store Review Checklist:**
   - **Health / Medical Disclaimer:** Clearly state in App Store description and review notes that Nourish is an informational baby-care logging tool — not a medical device, diagnosis tool, or substitute for a pediatrician — and that AI responses require a user-provided Google AI Studio Gemini key with offline emergency red-flag alerts (`108 / 112`).
   - **App Privacy Label:** Report *"Data Not Collected"* on Nourish servers (all logs stay local on device; optional Gemini prompts are anonymized with name/DOB/gender/weight stripped and sent directly to Google).
   - **Screenshots:** Capture real iPhone screenshots (`6.9"` / `6.5"` sizes as required by App Store Connect) in Day Mode and 3 AM Night Mode.
   - **Demo / Review Notes:** Tell App Review there is **no login required** and mention the built-in **Demo Data** toggle during onboarding (or in Baby → Settings) so reviewers can explore charts, meals, and vaccines immediately.

---

## Troubleshooting Quick Reference

| Issue | Fix |
| :--- | :--- |
| `expo-widgets` missing in Expo Go | Expected — use `preview` APK, `ios-simulator` build, dev client, or production build. |
| `eas: command not found` | Use `npx --yes eas-cli@latest <command>`. |
| iOS Simulator runtime fails to download | Check disk space (`df -h /`); free up at least **~20 GB** before downloading in Xcode 27.3. |
| Web build feels slow or hits WASM errors | Confirm `src/services/install-local-storage.web.ts` exists and re-run `npx expo export -p web`. |
| Production version number collision | `eas.json` uses `"appVersionSource": "remote"` and `"autoIncrement": true` — let EAS increment build numbers automatically. |
| Widget doesn't update after toggling setting | Verify App Group `group.dev.leoxur.feeder` is attached to both app and `ExpoWidgetsTarget` provisioning profiles on Apple Developer Portal. |
