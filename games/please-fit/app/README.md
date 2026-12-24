# Please Fit — Android wrapper (playtest)

This wraps the browser game (in the parent folder) as an installable Android app
using [Capacitor](https://capacitorjs.com/). The game itself lives one level up;
this folder only packages it.

## What this build is
- A **playtest / debug** build: installable on a phone, but **not** signed for the
  Play Store and with **no ads or payments yet** (those come next).
- The shipped JavaScript is **obfuscated** (see `build-web.mjs`): variable names are
  mangled, every string is hidden in an encoded table, and the internal test/cheat
  hooks are stripped out. `three.min.js` is left as-is (already minified, MIT).
- Honest limit: obfuscation makes the code hard to read, copy or mod, but nothing
  that runs on a phone can be made impossible to change. Real money is protected by
  keeping purchase checks on a server — that comes with the ads/payments stage.

## Build it again
```
npm install                 # once
npm run build:web           # copy + obfuscate the game into www/
npx cap sync android
cd android && ./gradlew assembleDebug
# APK: android/app/build/outputs/apk/debug/app-debug.apk
```
`KEEP_HOOKS=1 npm run build:web` keeps the internal hooks (for automated testing only).

## App identity
- Name: **Please Fit** — App ID: **com.pleasefit.game** (change in
  `capacitor.config.json` and re-run `npx cap sync` before publishing; use a domain
  you control).
- Icon and splash come from `assets/` via `npm run assets`.

## Next steps (ads, payments, store signing)
1. Add AdMob + Google Play Billing (or each store's SDK) as Capacitor plugins.
2. Add a tiny server to validate purchases (so a modded app can't unlock things).
3. Generate a signing key and build a signed release `.aab`/`.apk`.
