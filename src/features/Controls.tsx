import React, { useState } from 'react';
import { View, Text, Pressable, TextInput, Alert } from 'react-native';
import { useTheme } from '../theme';
import { useDeviceStore } from '../store/deviceStore';
import { openBluetoothSettings, launchApp, companionChoices } from '../../modules/earbud-native';

export function Controls({ address }: { address: string }) {
  const {
    theme: { colors: c },
  } = useTheme();
  const app = useDeviceStore((s) => s.trackedDevices[address]?.companion);
  const [apps, list] = useState<{ label: string; id: string }[]>();
  const [query, search] = useState('');
  function save(companion?: { label: string; id: string }) {
    useDeviceStore.setState((s) => ({
      trackedDevices: {
        ...s.trackedDevices,
        [address]: { ...s.trackedDevices[address], companion },
      },
    }));
    list(undefined);
    search('');
  }
  const button = (name: string, action: () => void) => (
    <Pressable
      key={name}
      accessibilityRole="button"
      onPress={action}
      style={{
        minHeight: 48,
        padding: 14,
        backgroundColor: c.surfaceContainerHigh,
        borderRadius: 16,
      }}
    >
      <Text style={{ color: c.onSurface }}>{name}</Text>
    </Pressable>
  );
  return (
    <View style={{ gap: 10 }}>
      <Text style={{ color: c.onSurface, lineHeight: 22 }}>
        Noise cancellation, transparency and tap gestures depend on your earphones. Use Android
        device settings or choose the official companion for this pair. Changes happen in that app.
      </Text>
      {button('Bluetooth device settings', openBluetoothSettings)}
      {app && (
        <>
          {button('Open ' + app.label, () => {
            if (!launchApp(app.id))
              Alert.alert('App unavailable', 'Choose an installed companion.');
          })}
          {button('Forget companion', () => save())}
        </>
      )}
      {button(apps ? 'Close app picker' : 'Choose companion app', async () => {
        if (apps) {
          list(undefined);
          return;
        }
        try {
          list(await companionChoices());
        } catch {
          Alert.alert('App picker unavailable');
        }
      })}
      {apps && (
        <>
          <TextInput
            style={{ minHeight: 48, color: c.onSurface }}
            placeholder="Filter installed apps"
            placeholderTextColor={c.onSurfaceVariant}
            onChangeText={search}
            value={query}
          />
          {apps
            .filter((a) =>
              (a.label + ' ' + a.id).toLowerCase().includes(query.trim().toLowerCase()),
            )
            .map((a) => button(a.label + ' · ' + a.id, () => save(a)))}
        </>
      )}
    </View>
  );
}
