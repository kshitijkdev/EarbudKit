import React, { useState } from 'react';
import { View, TextInput, Text, Pressable, Alert, Share } from 'react-native';
import { useTheme } from '../theme';
import { useDeviceStore, TrackedDevice } from '../store/deviceStore';
import { useEqualizerStore } from '../store/equalizerStore';
import { useRules } from './Routines';
import { readProfile } from './profile';

export function ProfilePanel({ device: d }: { device: TrackedDevice }) {
  const {
    theme: { colors: c },
    themeMode,
    accentColor,
    setThemeMode,
    setAccentColor,
  } = useTheme();
  const [input, type] = useState('');
  const [notes, edit] = useState(d.passport ?? '');
  const address = d.address;
  const field = {
    color: c.onSurface,
    padding: 14,
    minHeight: 54,
    borderRadius: 16,
    backgroundColor: c.surfaceContainerHigh,
  };
  function backup() {
    const rules = useRules
      .getState()
      .rules.filter((r) => r.device === address)
      .map(({ start, end, weekend, volume, minutes, eq }) => ({
        start,
        end,
        weekend,
        volume,
        minutes,
        eq,
      }));
    type(
      JSON.stringify({
        version: 1,
        nickname: d.nickname,
        icon: d.icon,
        threshold: d.lowBatteryThreshold,
        alerts: d.disconnectAlertEnabled,
        theme: themeMode,
        accent: accentColor,
        bands: useEqualizerStore.getState().getDeviceConfig(address).bandLevels.slice(0, 5),
        rules,
      }),
    );
  }
  function restore() {
    try {
      const p = readProfile(input, address);
      Alert.alert(
        'Replace profile for ' + d.nickname + '?',
        'This replaces the nickname, icon, alerts, theme, EQ and ' +
          p.rules.length +
          ' incoming routines. Restored EQ and routines start disabled.',
        [
          { text: 'Cancel' },
          {
            text: 'Restore',
            onPress: () => {
              const store = useDeviceStore.getState();
              store.updateNickname(address, p.nickname);
              store.updateIcon(address, p.icon);
              store.setLowBatteryThreshold(address, p.threshold);
              store.setDisconnectAlert(address, p.alerts);
              setThemeMode(p.theme);
              setAccentColor(p.accent);
              useEqualizerStore.setState((s) => ({
                configs: {
                  ...s.configs,
                  [address]: { enabled: false, preset: 'Custom', bandLevels: p.bands },
                },
              }));
              if (d.isConnected) useEqualizerStore.getState().applyToHardware(address);
              useRules.setState((s) => ({
                rules: [...s.rules.filter((r) => r.device !== address), ...p.rules],
              }));
              type('');
            },
          },
        ],
      );
    } catch {
      Alert.alert('Invalid backup', 'No changes applied.');
    }
  }
  const button = (name: string, action: () => void) => (
    <Pressable
      accessibilityRole="button"
      onPress={action}
      style={{ minHeight: 48, justifyContent: 'center' }}
    >
      <Text style={{ color: c.primary, fontWeight: '600' }}>{name}</Text>
    </Pressable>
  );
  return (
    <View style={{ gap: 8 }}>
      <TextInput
        style={field}
        multiline
        value={notes}
        onChangeText={edit}
        maxLength={2500}
        placeholderTextColor={c.onSurfaceVariant}
        placeholder="Model, purchase date, warranty and listening notes"
      />
      {button('Save notes locally', () => {
        useDeviceStore.setState((s) => ({
          trackedDevices: {
            ...s.trackedDevices,
            [address]: { ...s.trackedDevices[address], passport: notes },
          },
        }));
        Alert.alert('Notes saved');
      })}
      <Text style={{ color: c.onSurface }}>
        Backups include the nickname, icon, alert settings, theme, EQ and Studio routines. Notes,
        addresses, location history and listening data stay on this device.
      </Text>
      {button('Generate backup text', backup)}
      <TextInput
        style={field}
        maxLength={80000}
        multiline
        placeholder="Paste backup here"
        placeholderTextColor={c.onSurfaceVariant}
        value={input}
        onChangeText={type}
      />
      {!!input && button('Share text', () => Share.share({ message: input }))}
      {button('Review restore', restore)}
    </View>
  );
}
