# Working on EarbudKit

Use Node 24, Android Studio's JDK and the Android SDK. Run npm ci, npm run typecheck, npm test and npm run layout:check. The Gradle wrapper runs from android/. Use gradlew.bat on Windows or bash gradlew on Linux.

- Run :earbud-native:testDebugUnitTest for the Kotlin tests.
- Build :app:assembleDebug for development with Metro, :app:assemblePreview for a separate, debug-signed installation with embedded JavaScript, and :wear:assembleDebug for the standalone watch.
- Only sign a production release with your own keystore. Keep signing files outside Git.
- Follow qa/COMPATIBILITY.md for physical checks. Include phone version and hardware type in issues. Remove location, Bluetooth addresses and device names from logs.

## Architecture

Expo Router owns screens in app/. The local Expo module in modules/earbud-native handles Android Bluetooth, AudioTrack, widgets and platform actions. src/features/devices/useBluetoothDevices.ts reconciles live events with Zustand. Studio settings and presets use AsyncStorage. src/features/history.ts stores at most 2,000 events per device in SQLite and reads the newest 250 for estimates. Preview and release manifests remove the network permission contributed by dependencies.

Test missing capabilities and permission denial. Never generate substitute battery readings or RF signals. Keep profile imports versioned, bounded and disabled until the owner enables actions.
