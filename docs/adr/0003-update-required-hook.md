# ADR 0003: `onUpdateRequired` for web code (J15, contract B30)

22 Dec 2026. Status: accepted (lane D, backlog: "Capacitor JS onUpdateRequired hook so the Android pin can move").

## Problem
Android v0.10.9 and StraitSDK 0.11.10 hold back a link when the app is older than the workspace's minimum version
(engine ADR 0240, shared-spec ADR 0014) and call the app's `onUpdateRequired`. A Capacitor app's code is JavaScript and
had no way to set that hook: on Android (a pure-JVM SDK with no UI) the link would vanish with only a Logcat line, so
0.4.8 kept Android on v0.10.8, below the gate, and the two platforms drifted.

## Who it serves
Capacitor / Ionic developers who set a minimum app version on the developer page, and the people tapping their links:
they see "Update the app to see this" instead of landing on the wrong page or nothing.

## Options
1. **Do nothing** (stay on v0.10.8): Android never gets B30; iOS already may (SwiftPM `from:` resolves 0.11.10).
2. **A JS event the app subscribes to after creation** (`strait.onUpdateRequired(cb)`): needs a native round trip each
   time the set of callbacks goes empty/non-empty, and a hook set after `start()` misses the launch link.
3. **Chosen: a `createStrait` option, the same name and shape as React Native's** (`onUpdateRequired(info)`). Known
   before `start()`, so JS passes `updateHook: true` to the native `start` and the native side sets the SDK's hook before
   the client starts; JS subscribes to the `updateRequired` event at creation (Capacitor retains it until consumed).
   Without the option: iOS keeps StraitSDK's own sheet (nil hook), and Android shows a plain `AlertDialog` with the
   design book's words from `UpdateSheet` once per launch, so both platforms meet B30's "else the SDK's own sheet".

## Security lens
`storeUrl` from the engine is passed on only when it starts with `https://` (JS filter; Android falls back to the
app's own Play page), so a tampered reply cannot open an arbitrary scheme. No new storage, endpoint or data sent; the
kept link (B30) is the native SDKs' existing code and is not written while off or waiting for consent.

## Architecture lens
No engine, wire or database change. The only new native surface is one start option and one event. Failure modes: a
throwing JS hook is contained (the same `each` guard as `onLink`); no Activity on Android = no dialog (the link is
still kept for a day). Tests: `test/strait.test.ts` (hook wiring, https filter, stop removes the listener),
`test/versions.test.ts` (pins, hook set before start on both sides). CI builds the Android and iOS sample apps.

## Cost
Zero runtime cost when no minimum is set.
