/**
 * Expo config plugin — Android release signing + "install update" permission.
 *
 * Runs during `expo prebuild` and re-applies two edits to the generated
 * `android/` project, so they survive a fresh prebuild instead of being
 * clobbered when the native folders are regenerated:
 *
 * 1. A `release` signingConfig in `android/app/build.gradle` that reads
 *    `<repo>/release-keys/keystore.properties` (keystore filename + store /
 *    key passwords). The release build FAILS if that file is missing, so a
 *    "release" APK is never silently signed with the debug key — a debug-
 *    signed APK installed over a release-signed one would fail as a
 *    "different app" (signature mismatch) and break the update path.
 *
 *    LOCAL BUILDS ONLY. EAS cloud builds sign with EAS-managed credentials
 *    (upload the existing keystore via `eas credentials` so the signature
 *    stays identical — see docs/RELEASE.md), and `release-keys/` is not
 *    uploaded to EAS, so this injection is skipped when EAS_BUILD is set.
 *
 * 2. The `REQUEST_INSTALL_PACKAGES` permission, so the in-app
 *    "Install update" flow can launch Android's package installer. Android
 *    still shows its own confirmation / "allow from this source" prompt —
 *    this just makes the app a permitted installer source, it never bypasses
 *    the system dialog.
 *
 * See `docs/RELEASE.md` for the full release workflow.
 */
const { withAppBuildGradle, withAndroidManifest } = require('expo/config-plugins');

const RELEASE_SIGNING = `
        release {
            def keystoreProps = rootProject.file('../release-keys/keystore.properties')
            if (keystoreProps.exists()) {
                def ks = new Properties()
                ks.load(new FileInputStream(keystoreProps))
                storeFile rootProject.file('../release-keys/' + ks['storeFile'])
                storePassword ks['storePassword']
                keyAlias ks['keyAlias']
                keyPassword ks['keyPassword']
            } else {
                throw new GradleException('release-keys/keystore.properties is missing — create it before building a signed release APK (see docs/RELEASE.md).')
            }
        }`;

/**
 * Insert the release signingConfig into `signingConfigs { ... }` and point the
 * `release` buildType at it. Idempotent: a second run is a no-op.
 */
function applySigning(buildGradle) {
  if (buildGradle.includes('signingConfig signingConfigs.release')) {
    return buildGradle; // already applied
  }

  // 1. Add the release signingConfig block inside `signingConfigs { ... }`.
  const withRelease = buildGradle.replace(
    /signingConfigs \{([\s\S]*?)\n    \}/,
    (m, inner) => `signingConfigs {${inner}\n${RELEASE_SIGNING}\n    }`,
  );

  // 2. Point the release buildType at it. The debug buildType's signing line
  //    is the FIRST `signingConfig signingConfigs.debug` in the file and the
  //    release buildType's is the LAST — nothing after release references it,
  //    so replacing the last occurrence is unambiguous.
  const DEBUG_LINE = 'signingConfig signingConfigs.debug';
  const lastIdx = withRelease.lastIndexOf(DEBUG_LINE);
  if (lastIdx === -1) {
    throw new Error(
      '[with-release-signing] Could not find the release buildType signing line in android/app/build.gradle — the React Native Gradle template changed. Check docs/RELEASE.md.',
    );
  }
  const final =
    withRelease.slice(0, lastIdx) +
    'signingConfig signingConfigs.release' +
    withRelease.slice(lastIdx + DEBUG_LINE.length);

  if (!final.includes('signingConfig signingConfigs.release')) {
    throw new Error('[with-release-signing] Failed to apply release signing — check docs/RELEASE.md.');
  }
  return final;
}

module.exports = function withReleaseSigning(config) {
  // EAS cloud builds set EAS_BUILD (documented value "true", historically
  // "1") during `expo prebuild`. They sign with EAS-managed credentials and
  // `release-keys/` is not uploaded, so skip the local signingConfig there —
  // it would throw at Gradle config time. Local builds (EAS_BUILD unset)
  // behave exactly as before: loud failure if keystore.properties is missing.
  // Check truthiness, not an exact value, to survive either spelling.
  if (!process.env.EAS_BUILD) {
    config = withAppBuildGradle(config, (config) => {
      config.modResults.contents = applySigning(config.modResults.contents);
      return config;
    });
  }

  config = withAndroidManifest(config, (config) => {
    const perms = config.modResults.manifest['uses-permission'] ?? [];
    if (!perms.some((p) => p.$['android:name'] === 'android.permission.REQUEST_INSTALL_PACKAGES')) {
      perms.push({ $: { 'android:name': 'android.permission.REQUEST_INSTALL_PACKAGES' } });
      config.modResults.manifest['uses-permission'] = perms;
    }
    return config;
  });

  return config;
};
