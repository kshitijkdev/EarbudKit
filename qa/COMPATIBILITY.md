# Android hardware checks

No physical results recorded yet. Add one row per phone, Android version and headset. Omit addresses and user names.

| Phone / Android | Headset | Battery source | EQ bands | Codec visibility | Background events | Widget refresh | Stereo routing |
|---|---|---|---|---|---|---|---|

Run maestro test qa/studio.yaml with a development build and Metro running. Verify an empty device list, denied permissions and a reconnect with two devices. Pin and resize the widget, reopen the app, compare the timestamp after disconnect and try each launcher shortcut. At low output volume test left, right and Stop. Background the app during noise playback. Check that time windows spanning midnight run only once and clearing history survives restart.

## Emulator baseline

Android API 37, x86_64, offline preview package. Verified cold start through earbudkit:///studio, empty-state guidance, English/Spanish/Hindi navigation, Rain start and stop controls, denied-permission diagnostics and rejection of an unknown scene ID. The emulator had no audio output or paired accessory. No physical compatibility result is implied.

## Earphone-specific acceptance checks

1. Test one classic headset, a BLE device with a single battery and a pair with multiple reported components. Verify missing, duplicate and zero readings. Disconnect during a read and confirm the old snapshot disappears.
2. With earbuds removed and media volume low, verify left/right isolation. Switch routes during the test. Confirm the locator cannot start on a mismatched route.
3. Compare seal preferences and manual sync readings across two pairs. Verify the selected profile survives restart and is removed on forgetting the device.
4. Test restore ordering with calibration, a pinned profile and a scheduled rule. Check that companion selection stays local and a removed app shows a recovery message.
