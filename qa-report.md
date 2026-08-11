# QA Report — To-Do-List (Expo SDK 54)

Date: 2026-08-11 · Branch `main` @ `879253d` + uncommitted QA setup changes

## 1. Environment

| Item | Value |
|---|---|
| Expo | `~54.0.35`, RN `0.81.5`, react `19.1.0`, expo-router `~6.0.24` |
| Build | Debug dev build (`npx expo prebuild --platform android` + `gradlew app:assembleDebug`), package `com.anonymous.ToDoList` |
| Device A | Real Android phone — **not connected / excluded (user: skip two-device sync)** |
| Device B | Pixel_7 AVD (`emulator-5554`), x86_64, API level per AVD |
| Firebase | Local Firestore **emulator** v1.22.0 on `:8080` (UI `:4000`), project `to-do-list-96a95`, rules `allow read, write: if true` |
| Emulator wiring | Env-gated `connectFirestoreEmulator` added to `src/utils/firebase.ts` (`EXPO_PUBLIC_FIREBASE_EMULATOR=1`, default host `10.0.2.2`) |
| Metro | `EXPO_PUBLIC_FIREBASE_EMULATOR=1 npx expo start` on `:8081` |
| Gates | `npx tsc --noEmit` ✅ · `npx expo-doctor` 18/18 ✅ · `npx expo export --platform android` ✅ |
| OS notifications | Tested on dev build (Expo Go guard is a no-op) |
| QA instrumentation | Temp `console.log("[qa-schedule] …")` in `resyncSchedule` (to be removed) |

## 2. Defect table

<!-- Fill as phases run: ID | Area | Severity | Repro steps | Expected | Actual | Verdict -->

| ID | Area | Severity | Repro steps | Expected | Actual | Verdict |
|----|------|----------|-------------|----------|--------|---------|
| | | | | | | |

## 3. Per-feature-area verdict

| Area | Verdict |
|------|---------|
| Environment integrity & persistence (P1) | |
| CRUD + recurrence + timer (P2) | |
| Notifications (P3) | |
| Auth & databases (P4) | |
| Sync — two devices (P5) | **SKIPPED** — per user instruction |
| Display & settings (P6) | |
| Console & robustness (P7) | |

## 4. Temp instrumentation cleanup

- [ ] `console.log` in `resyncSchedule` (`notifications.native.ts`) — remove.
- [ ] Emulator wiring in `firebase.ts` + `.env.example` — keep or remove (documented).
- [ ] `package.json` scripts changed by prebuild (`android`/`ios` → `expo run:*`) — restore to `expo start --android/--ios` unless dev-build workflow is wanted.
