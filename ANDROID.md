# ZULU AI Android build

The Android wrapper is a thin Capacitor shell around the hosted ZULU AI application. It loads the HTTPS production URL, so it requires an internet connection and the Render service to be available. It does not bundle the Next.js server or provide offline AI.

## Build

GitHub Actions workflow: `.github/workflows/android-apk.yml`.

- Run it manually from Actions → ZULU AI Android APK → Run workflow, or push a change to one of its watched paths on `main`.
- Download the `zulu-ai-android-apk` artifact from the completed run.
- Install `app-debug.apk` on an Android phone. Android may ask to allow installs from the browser/file manager used to open it.
- The debug APK is signed with Android's debug key. It is suitable for testing, not a public production release.

The app icon currently uses the text-only ZULU wordmark because the original scribble-octopus artwork is not in the repository. Replace it only with the exact original asset supplied by the owner.
