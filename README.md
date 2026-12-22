<!-- Header: the same in every Strait SDK README (design system v5). -->
<p align="center">
  <a href="https://straitlink.in">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset=".github/assets/strait-lockup-dark.svg">
      <img src=".github/assets/strait-lockup.svg" alt="Strait" width="160" height="53">
    </picture>
  </a>
</p>

<h1 align="center">Strait SDK for Capacitor and Ionic</h1>

<p align="center"><strong>Straight to the screen. On the record.</strong><br>
A tap opens the exact screen, and every link open and install is recorded in your Strait dashboard.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@straitlink/capacitor"><img alt="npm" src="https://img.shields.io/npm/v/@straitlink/capacitor?style=flat-square&labelColor=0F0D0A&color=423B33"></a>
  <a href="https://straitlink.in/platform-status/"><img alt="SDK: New" src="https://img.shields.io/badge/SDK-new-423B33?style=flat-square&labelColor=0F0D0A"></a>
  <a href="https://github.com/strait-link/strait-sdk-capacitor/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/strait-link/strait-sdk-capacitor/ci.yml?branch=main&label=CI&style=flat-square&labelColor=0F0D0A"></a>
  <a href="LICENSE"><img alt="Licence: MIT" src="https://img.shields.io/badge/licence-MIT-423B33?style=flat-square&labelColor=0F0D0A"></a>
</p>

<p align="center">
  <a href="https://straitlink.in/docs/sdks/capacitor/">Docs</a> ·
  <a href="https://straitlink.in/platform-status/">Platform status</a> ·
  <a href="CHANGELOG.md">Changelog</a> ·
  <a href="#docs-and-support">Talk to the Strait team</a>
</p>

`@straitlink/capacitor` gives a Capacitor 8 app (Ionic, Vue, React, Angular or plain JS) direct
links (App Links, Universal Links, custom schemes), deferred links that survive the install, and
link-open analytics. It wraps the Strait [Android](https://github.com/strait-link/strait-sdk-android)
and [iOS](https://github.com/strait-link/strait-sdk-swift) SDKs, and its API matches
[`@straitlink/react-native`](https://github.com/strait-link/strait-sdk-react-native).

## Guided setup

There's no `strait init` for Capacitor yet: the three steps below are the whole setup. Or let your AI coding tool do it: connect the [Strait MCP server](https://straitlink.in/docs/mcp/) and run its `get_started` prompt with platform `capacitor`; it pastes the exact setup from the docs. Then check that your link domain lists your app:

```sh
npx @straitlink/cli doctor --host <your-handle>.strait.link --android <your.package> --ios <your.bundle.id>
```

## Quick start (60 seconds)

You need: a Capacitor 8 app with `android/` and/or `ios/` added, and from
**your developer page** your publishable key (`st_pub_live_…`) and link domain
(`https://<your-handle>.strait.link`).

Android builds of a Capacitor 8 app need JDK 21 (Capacitor's own requirement; with JDK 17 the
Gradle build fails). Android Studio's bundled JDK is 21; on the command line check `java -version`.

**1. Install and sync**

```sh
npm install @straitlink/capacitor
npx cap sync
```

**2. Start it when your app starts** (for example in `main.ts`)

```ts
import { createStrait } from '@straitlink/capacitor';

const strait = createStrait({
  publishableKey: 'st_pub_live_…',            // safe in apps; never the secret key
  endpoint: 'https://<your-handle>.strait.link',
});
strait.onLink((e) => {
  console.log('Strait link:', e.kind, e.route, e.matched, e.path);
  if (e.matched && e.path) router.push({ path: e.path, query: e.params }); // your router
});
strait.start();
```

**3. Let the app claim your link domain**

- Android, `android/app/src/main/AndroidManifest.xml`, inside the main `<activity>`:

  ```xml
  <intent-filter android:autoVerify="true">
      <action android:name="android.intent.action.VIEW" />
      <category android:name="android.intent.category.DEFAULT" />
      <category android:name="android.intent.category.BROWSABLE" />
      <data android:scheme="https" android:host="<your-handle>.strait.link" />
  </intent-filter>
  ```

- iOS, Xcode → App target → Signing & Capabilities → **+ Associated Domains** →
  `applinks:<your-handle>.strait.link`.
- In **step 2 of your developer page**: your Android package name + signing SHA-256, and your
  Apple Team ID + bundle ID. Strait then serves `assetlinks.json` and the
  `apple-app-site-association` file for you.

**You should see:** run the app on a phone or emulator, then open one of your links:

```sh
adb shell am start -a android.intent.action.VIEW -d "https://<your-handle>.strait.link/<code>"
xcrun simctl openurl booted "https://<your-handle>.strait.link/<code>"
```

The app opens on the link's screen and the console prints
`Strait link: direct app_link true /p/42` (your path). The open shows up in the dashboard's
Analytics within a minute. On a fresh install the first launch prints a `deferred` event instead.

### Check your setup

In a debug build, after `start()`:

```ts
const report = await strait.doctor();
for (const f of report.findings) console.log(f.severity, f.id, f.title, f.fix);
```

**You should see** `ok key.ok`, `ok app.listed` and, on Android, `ok cert.listed`. Anything marked
`error` comes with the fix, for example `cert.missing`: "Add AB:CD:… in Dashboard → Apps & stores.
Debug, release and Play App Signing keys each have their own fingerprint."

## User consent / opt-out

If your app asks for consent first (for example under India's DPDP Act or a GDPR consent flow in the EU), call `await strait.setEnabled(false)` until the person agrees: Strait then sends no open reports or events, does no install matching, and deletes reports waiting on the device (and the install tap behind the day 1 / 7 / 30 "came back" notes, which then never resume). The choice is kept across launches on the phone; `setEnabled(true)` turns it back on (default: on) and `isEnabled()` reads it. It works before `start()`, so a first-launch consent screen can call it first; `setEnabled(true)` then runs the deferred check.
Links that carry their own destination still open your screens. A Strait short link is looked up through the engine's `/v1/lookup`, which records nothing (no tap, no open, no tap id), so it still opens the right screen; only if that lookup fails (offline) does it come back `matched: false, reason: 'disabled'`. Whether you need consent, and for what, is a question for your own legal advice.

### Ask first (DPDP / GDPR)

Pass `waitForConsent: true` to `createStrait`. Until the person answers, Strait is off, exactly as after
`setEnabled(false)`: nothing reported or queued, no tap id kept, and `isEnabled()` is false. The first-launch
check waits too, so it still finds the install's deferred link once they agree. Their answer is kept on the
phone and always wins over the option.

```ts
const strait = createStrait({ publishableKey: 'st_pub_live_…', endpoint: 'https://acme.strait.link', waitForConsent: true });
await strait.start(); // sends nothing until the person agrees

// in your consent screen:
await strait.setEnabled(true);  // agreed: stored, the first-launch check runs now
await strait.setEnabled(false); // refused: stored, nothing is sent
```

Without the option (or with `false`) nothing changes: Strait is on until `setEnabled(false)`.

## Platform features

| Feature | Status | Notes |
|---|---|---|
| Android: direct links and deferred links | ● Live | Deferred = exact match through the Play Install Referrer (read for you). |
| iPhone links (Universal Links, custom schemes) | ● Live | Through Capacitor's AppDelegate / SceneDelegate proxy: no extra code. |
| iPhone: install matching (deferred links) | ● Live, off by default | Proven on a real iPhone with the Swift SDK (iPhone 13, iOS 26.1, 22 Dec 2026). Off until the workspace owner switches it on in your developer page → Health, read at runtime. [iPhone status](https://straitlink.in/iphone-status/). See the [iOS SDK](https://github.com/strait-link/strait-sdk-swift#iphone-you-choose-the-deferred-link-method). |
| iOS with CocoaPods | – Not yet | Swift Package Manager only (the Capacitor 8 default for new apps). |
| Web | – | Every call resolves a safe default; use [`@straitlink/web`](https://www.npmjs.com/package/@straitlink/web) for websites. |
| Published on npm | ● Live | `npm install @straitlink/capacitor` |

● Live · – Not yet. The same words as the
[platform status](https://straitlink.in/platform-status/) page.

## API

| Call | What it does |
|---|---|
| `createStrait({ publishableKey, endpoint, linkHosts?, waitForConsent?, onUpdateRequired? })` | One client per app. Throws only for a missing or secret key. `linkHosts` adds custom short-link hosts or old `<x>.page.link` hosts. `onUpdateRequired`: see [When the app is too old for a link](#when-the-app-is-too-old-for-a-link). |
| `start()` | Reads the link that launched the app, listens for new ones, runs the deferred check once per install, sends saved open reports. Call it once, after `onLink`. |
| `onLink(cb)` | Every link event, including ones from before you subscribed. Returns an unsubscribe. |
| `onLinkStart(cb)` | A link just arrived and is being resolved: show a loading state. |
| `checkDeferred()` | Asks for the deferred link again (settings or debug screens). Doesn't add an install. |
| `trackEvent(name, { value, currency, linkId, clickId, eventId })` | Conversion or revenue event, placed on the tap of the last attributed open (7 days). `eventId` = your order id, stored once (left out, the SDK makes one). Resolves `true` when accepted; an event that can't be sent (offline, server busy) is kept and sent later with the open reports. Revenue you must trust: send it from your server with the secret key (the publishable key is public). |
| `setUserId(id \| null)` | Your own user id, after your sign-in: later `trackEvent` calls carry it to your `app.event` webhook (`userId`, `userIdHashed`) so you can join events to your users (contract B27). Emails and phone numbers are hashed (SHA-256) on the phone by the native SDK and never leave it raw: to join, hash your own value the same way (the lower-cased email, letter by letter: `İ` → `i̇`, `Σ` → `σ`, shared-spec ADR 0011; for a phone, `+` and its digits when written with `+` or `00`, e.g. `+919876543210` as stored in E.164, else its digits; shared-spec ADR 0010). Memory only: call it again when the app starts signed in, `setUserId(null)` on sign-out. Ignored while switched off (`setEnabled(false)` clears it). Works before `start()`. |
| `pendingOpenReports()` / `flushOpenReports()` | Open reports saved while offline (sent again on start and resume). After a 429/5xx the queue waits (15 s up to 1 h, at least the server's `Retry-After`) before sending again. |
| `deviceClass()` | `phone` or `tablet` (iPad / 600 dp and up), as sent with open reports. |
| `openStoreSheet(url, options?)` | The app store inside your app for one of your links (another app to install), deep link kept through the install. Options: `androidPackage`, `listing`, `inline`, `appStoreId`, `providerToken`, `customProductPageId`, `style`. Resolves `{ opened, method, clickId, linkId, referrer, reason }`. |
| `setEnabled(enabled)` / `isEnabled()` | Opt-out switch for consent flows (see above). Kept on the phone; works before `start()`. With `waitForConsent: true`, off until answered. |
| `doctor()` | Setup check for debug builds (key, endpoint, this app listed in your link domain's files, Android signing certificate). Resolves `{ ok, findings }`. |
| `stop()` | Stops delivering events to this object. |

`LinkEvent`: `id, kind (direct|deferred), route (app_link|custom_scheme|install_referrer|fingerprint|clipboard),
appState (closed|background|foreground), matched, reason, rawUrl, url, path, params, linkId, referralCode, ms, at`.
After `createStrait`, nothing throws: a failure resolves `matched: false` with a `reason`, `false`, `0` or nothing.

### When the app is too old for a link

On your developer page you can set the oldest app version that should open links, per OS (for a link to a screen
only newer builds have). From plugin 0.4.9 (Android v0.10.9 / StraitSDK 0.11.10), a link that needs a newer app does
**not** reach `onLink` (the old app would land on the wrong page). Instead:

```ts
const strait = createStrait({
  publishableKey: 'st_pub_live_…',
  endpoint: 'https://<your-handle>.strait.link',
  onUpdateRequired: ({ appVersion, minVersion, storeUrl, url }) => {
    showUpdateScreen({ storeUrl }); // your "Update the app to see this" screen; open storeUrl on the button
  },
});
```

`onUpdateRequired` runs for every such link with `{ appVersion, minVersion, storeUrl?, url? }` (`storeUrl` is
https only; on Android it falls back to your app's Google Play page). Left out, the plugin shows its own sheet once
per launch: on iOS StraitSDK's App Store sheet, on Android a dialog ("Update the app to see this", "Update on Google
Play", "Not now"). **Strait keeps the link for a day:** when the person updates and opens the app within 24 hours,
`start()` hands that link to `onLink` once (contract B30). Nothing is kept while switched off or waiting for consent.
Without a minimum set on your developer page nothing changes.

## How it works

The plugin is a thin layer. All link logic (resolving short links, the once-per-install deferred
check, open reports and their retry queue, app-state labels) runs in the native SDKs, which share
golden test vectors with the Strait engine:

- **Android:** `strait-sdk-android` **v0.10.9** from JitPack (the version is pinned in `android/build.gradle`). The plugin adds JitPack to your Gradle
  repositories, limited to the `com.github.strait-link` group, so nothing else is ever fetched from
  it. It reads the Play Install Referrer (`com.android.installreferrer:installreferrer:2.2`), the launch
  intent and `onNewIntent`, and keeps state in SharedPreferences (`strait`).
- **iOS:** `StraitSDK` **0.11.10+** through Swift Package Manager (pinned in `Package.swift`). Links come from Capacitor's
  `capacitorOpenURL` / `capacitorOpenUniversalLink` notifications; state lives in `UserDefaults`.

**Reinstalls (contract B6a):** Android Auto Backup and restored iPhones bring the "deferred check
done" flag back after a reinstall. The plugin passes the app's install time to the native SDKs
(Android `firstInstallTime`; iOS a marker file kept out of backups), so a reinstall from a link still
gets its deferred link and is counted. An app update is never a new install. No app code needed.

**Versions on each open (contract B25):** every open and install the plugin records carries your app's
version (Android `versionName`, iOS `CFBundleShortVersionString`) and `capacitor/<plugin version>` as the SDK
version, so Dashboard and the taps export show which build sent it. No app code needed.

**"Came back" notes (contract B28, from plugin 0.4.8: Android v0.10.8 / StraitSDK 0.11.9):**
so the dashboard can show whether the people a campaign brought came back (D1 / D7 / D30), the native SDKs send at
most three tiny notes per install, ever, on day 1, 7 and 30 after the install, carrying only the install's tap id (no
device id, no user id, no URL). Nothing while switched off; `setEnabled(false)` deletes the stored install tap. No app code needed.

What gets recorded, the privacy details and the match methods are the same as the native SDKs:
see [Android](https://github.com/strait-link/strait-sdk-android#what-strait-records-automatically-no-extra-code)
and [iOS](https://github.com/strait-link/strait-sdk-swift#what-strait-records-automatically-no-extra-code).

### Testing a deferred link on an Android emulator

A sideloaded app never gets a Play Install Referrer. **Debug builds only** accept a stand-in on the
first launch after install (release builds ignore it):

```sh
adb shell am start -n <your.package>/.MainActivity \
  --es strait.debugReferrer "'strait_link=lnk_…&strait_click=…'"
```

Take both values from the Play Store URL your link redirects an Android phone to (its `referrer=`).

## Size and speed

Measured 25 Oct 2026 on 0.3.0.

| What | Size or time | How it was measured |
|---|---|---|
| npm package | 15.6 KB download, 50 KB unpacked (JS, plus the Android and iOS plugin sources) | `npm pack --dry-run` |
| In your web bundle | 1.5 KB minified, 0.8 KB gzip (`@capacitor/core` is yours already) | esbuild 0.25 `--bundle --minify` |
| Native | the Android SDK (about 35 KB of dex after R8) and the Swift SDK (about 280 KB of arm64 code before App Store compression); see their READMEs | measured in those repos |
| Start-up (JS side) | 3.0 ms to load the module with `@capacitor/core` + 0.07 ms for `createStrait(...)` | fresh Node 26 process, median of 25. The native side's start-up is in the Android and Swift READMEs |

## Sample app

[`examples/capacitor-app`](examples/capacitor-app): a plain-JS Capacitor app with two screens
(Home and Product), a "Check deferred link" button and a "Log a purchase" button. CI builds it for
Android and the iOS Simulator on every pull request.

```sh
cd examples/capacitor-app && npm install
STRAIT_PUBLISHABLE_KEY=st_pub_live_… STRAIT_ENDPOINT=https://<your-handle>.strait.link npm run sync
npx cap run android    # or: npx cap run ios
```

## Docs and support

- **Docs:** [straitlink.in/docs/sdks/capacitor/](https://straitlink.in/docs/sdks/capacitor/) · [platform status](https://straitlink.in/platform-status/) · [troubleshooting](https://straitlink.in/docs/troubleshooting/)
- **Talk to the Strait team:** [support@straitlink.in](mailto:support@straitlink.in) (replies within 1 working day, IST) or call +91 81218 61890.
- **Bugs and feature requests:** [open an issue](https://github.com/strait-link/strait-sdk-capacitor/issues) on this repo.
- **Security:** never in a public issue. Write to security@straitlink.in (see [SECURITY.md](SECURITY.md)).
