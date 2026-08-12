# Building & Releasing an Offline APK

This app is an **offline-first Android app** distributed as a manually-shipped
`.apk` file — no Play Store, no cloud updater. Users install the APK directly
and it works fully offline (all data lives in local SQLite, `app.db`).

The APK you send is the update artifact. When a user installs a newer APK
**over** an existing install, Android's package installer performs a normal
in-place update and keeps all local data.

## The one rule that makes updates work

Every new APK release must satisfy **all three** of these:

```
same application ID  (com.anonymous.ToDoList)
  +  same release signing key  (release-keys/release.jks)
  +  higher versionCode  (android.versionCode in app.json)
  =  Android recognizes it as an update over the previous APK
```

If any one is missing the new APK is treated as a **different app** and the
installer refuses to update in place (you'd have to uninstall first, losing
data).

---

## How to make a new release (v1.0.0 → v1.1.0 example)

### 1. Bump the version — edit `app.json` only

This is the **single source of truth** for versioning. Edit two fields:

```jsonc
// app.json
{
  "expo": {
    "version": "1.1.0",            // versionName — shown in About + Android settings
    "android": {
      "versionCode": 2              // MUST be strictly greater than the last release
    }
  }
}
```

| Release | `version` (versionName) | `android.versionCode` |
|---------|------------------------|-----------------------|
| v1.0.0  | `1.0.0`                | `1`                   |
| v1.1.0  | `1.1.0`                | `2`                   |
| v1.2.0  | `1.2.0`                | `3`                   |

`versionCode` is the number Android uses to order updates — it must **always
increase**, never stay the same and never go backwards. `version` is just the
human label.

### 2. Regenerate the native project

`expo prebuild` copies the new version and the signing/install configuration
into `android/` (which is git-ignored and regenerable):

```
npx expo prebuild --platform android
```

`npx tsc --noEmit`   # typecheck first, so a typo doesn't cost a long build

### 3. Build the release APK

```
cd android
./gradlew assembleRelease
```

- Builds the signed release APK (signed with the release keystore — see below).
- First build on a fresh machine downloads Gradle + Android SDK components, so
  it takes a while.
- To speed up later builds: `./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a,armeabi-v7a`
  (skips x86 emulator ABIs; most real phones are arm64).

### 4. The APK

Result: **`android/app/build/outputs/apk/release/app-release.apk`**

Rename it for the user, e.g. `To-Do-List-v1.1.0.apk`.

### 5. Send it to the user

Transfer the file however you already share files (email, chat, USB, a link).
The user opens it on their phone and taps **Install**:

- If they have the previous version installed: Android updates it in place and
  **keeps all local data**.
- If it's a fresh install: normal install, starts with empty local data.
- Android may ask to allow "install unknown apps" for the source app once —
  that's the standard sideloading prompt, not a security problem.

### 6. Verify after install

Open the app → Profile → **About** shows the new `Version` line (e.g.
`1.1.0 (build 2)`). All tasks/notes/settings that existed before are still
there — that's the whole point.

---

## How signing works

- **Keystore:** `<repo>/release-keys/release.jks` (generated once, git-ignored).
- **Credentials:** `<repo>/release-keys/keystore.properties` (git-ignored):

  ```properties
  storeFile=release.jks
  storePassword=CHANGE_ME
  keyAlias=release
  keyPassword=CHANGE_ME
  ```

- `plugins/with-release-signing.js` (registered in `app.json`) injects the
  release `signingConfig` into `android/app/build.gradle` every time you run
  `expo prebuild`. The release build **fails loudly** if `keystore.properties`
  is missing, so a release APK is never silently signed with the debug key
  (a debug-signed APK could not update over a release-signed install).

- The debug keystore (`android/app/debug.keystore`) is only for development
  builds and is never used for release APKs.

**This build's keystore fingerprint** (verify a future APK uses the same key
with `keytool -list -printcert -jarfile <apk>` — the SHA-256 cert must match):

```
SHA-256: 0A:DA:96:14:DC:5E:E2:AB:34:17:4B:F8:E7:5B:C0:C9:90:4B:79:8C:8C:A2:24:7D:48:65:81:A3:E0:0B:AB:D1
```

### ⚠️ Preserve the signing key — forever

The keystore is your **update identity**. Android only lets a new APK replace
an installed one when both are signed with the same key.

- **Back up the whole `release-keys/` folder** somewhere safe and private
  (it contains the keystore *and* its passwords).
- Never change the keystore, its alias, or its passwords between releases.
- **If the keystore is lost**, you can still build APKs — but they will not
  install over any existing install of this app (signature mismatch). Existing
  users would have to uninstall (losing local data) or restore from an export.
- If you ever think you'll need to rotate the key, do it before anyone
  installs the app — not after.

---

## EAS + GitHub Actions cloud builds (optional)

Local `gradlew assembleRelease` (above) and EAS cloud builds (below) both
produce a release APK signed with the SAME `release-keys/release.jks`, so
either path yields an APK that updates existing installs. Use whichever you
prefer — the GitHub workflow does not replace the local path.

### One-time setup (run once, on your machine)

1. **Log in to Expo:** `eas login`

2. **Link this project to EAS:** `eas init`
   Creates the project on EAS servers and adds `extra.eas.projectId` to
   `app.json`. Commit that change — the CI workflow needs it.

3. **Add the GitHub secret:** Expo dashboard → your account → **Access
   tokens** → generate a token. GitHub → repo → Settings → Secrets and
   variables → Actions → add `EXPO_TOKEN` with that value. The workflow
   authenticates to EAS with it.

4. **Upload the existing keystore to EAS (REQUIRED for production builds):**
   ```
   eas credentials
   ```
   → **Android** → **Keystore** → choose to manually provide / upload an
   existing keystore, and give it `release-keys/release.jks` with the
   store/key passwords from `release-keys/keystore.properties`.

   This is what keeps the EAS-built APK's signature identical to local
   builds. If you SKIP it, EAS generates a NEW keystore and the EAS APK is a
   *different app* — it will NOT update over existing installs. Preview
   builds don't need this; they're throwaway test APKs.

5. **Push the Firebase client config to EAS (optional — enables sync in
   deployed builds):**
   ```
   eas env:set --name EXPO_PUBLIC_FIREBASE_API_KEY --value "..." --visibility plaintext
   ```
   Repeat for the other five `EXPO_PUBLIC_FIREBASE_*` values from your `.env`
   (`AUTH_DOMAIN`, `PROJECT_ID`, `STORAGE_BUCKET`, `MESSAGING_SENDER_ID`, `APP_ID`).
   These are public client config (they ship in the JS bundle anyway), so
   `plaintext` visibility is fine. Do NOT add the emulator vars. If you skip
   this step, deployed builds run 100% local (same as dev without `.env`).

### Triggering a cloud build

- **Every push to `main`** builds the `preview` profile (a test APK).
- **Manually:** GitHub → Actions → **EAS Build** → *Run workflow* → choose
  `preview` or `production`.

The build runs on EAS servers (nothing native is built on your machine or the
GitHub runner). Watch progress and download the APK at expo.dev → your
project → **Builds**. The workflow uses `--no-wait`: it returns immediately
after queueing; the build continues on EAS.

### Versioning is still manual

`eas.json` sets `cli.appVersionSource: "local"`, so EAS uses `version` and
`android.versionCode` straight from `app.json` — same single source of truth
as the local path. Bump them and commit BEFORE triggering a `production`
build.

### Verify an EAS production APK

`keytool -list -printcert -jarfile <eas-apk>` → the SHA-256 must equal the
fingerprint above — same key as local builds.

---

## How local data survives updates

- All app data (tasks, notes, templates, custom categories, profile,
  notifications, theme, background, sync metadata) lives in the local SQLite
  database **`app.db`** via `expo-sqlite` (`src/utils/db.native.ts`).
- A normal in-place update (same app ID + same signing key + higher
  versionCode) does **not** touch the app's data directory — Android keeps it
  across the install. This is guaranteed by the OS, not by app code.
- The database has a **migration system**: schema changes are appended as
  numbered migrations in `src/utils/db.native.ts` (`MIGRATIONS`), tracked by
  `PRAGMA user_version`. Never "fix" a schema by dropping/recreating tables —
  add a migration entry so existing users' data upgrades in place.

---

## In-app "Install update" (optional convenience)

Profile → About → **Install update** lets a user pick an `.apk` from local
storage and hands it to Android's package installer (the same install dialog
as tapping the APK manually). It requires the `REQUEST_INSTALL_PACKAGES`
permission (added by `plugins/with-release-signing.js`) and the user allowing
"install unknown apps" for this app once. It never bypasses Android's
confirmation. The fully-manual flow (user taps the APK file directly) always
works and needs no app support.

---

## Build environment (first time on a machine)

- **Java 21** — e.g. Android Studio's bundled JBR
  (`C:\Program Files\Android\Android Studio\jbr`).
- **Android SDK** — set `ANDROID_HOME` (e.g. `%LOCALAPPDATA%\Android\Sdk`).
- Node deps: `npm install`.
- Version check: `npx expo-doctor`.

## What must never change between releases

1. `android.package` (`com.anonymous.ToDoList`) — changing it makes the new
   APK a *different app*; nothing updates and data stays behind.
2. The release signing keystore / alias / passwords.
3. `android.versionCode` must strictly increase each release.
4. The database must not be dropped/recreated — only migrated forward.
5. If you build via EAS, the keystore stored on EAS (`eas credentials`) must
   remain the same `release-keys/release.jks` — never re-upload a different
   keystore, or EAS APKs stop updating existing installs.
