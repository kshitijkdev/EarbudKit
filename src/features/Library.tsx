import { useDeviceStore } from '../store/deviceStore';
import Svg, { Polyline } from 'react-native-svg';
import React, { useState } from 'react';
import { Alert, Share, TextInput, View, Text, Pressable } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEqualizerStore } from '../store/equalizerStore';
import { useTheme } from '../theme';
import { factory, decode, Preset } from './presets';

const useLibrary = create<{ items: Preset[] }>()(
  persist(() => ({ items: [] as Preset[] }), {
    name: 'studio-library',
    version: 1,
    storage: createJSONStorage(() => AsyncStorage),
  }),
);
export function Library({ address }: { address: string }) {
  const {
    theme: { colors: c },
  } = useTheme();
  const items = useLibrary((s) => s.items);
  const device = useDeviceStore((s) => s.trackedDevices[address]);
  const pin = (pairSound?: number[]) =>
    useDeviceStore.setState((s) => ({
      trackedDevices: {
        ...s.trackedDevices,
        [address]: { ...s.trackedDevices[address], pairSound },
      },
    }));
  const eq = useEqualizerStore();
  const current = eq.getDeviceConfig(address);
  const [name, setName] = useState('');
  const [json, setJson] = useState('');
  const [qr, setQr] = useState('');
  const [undo, remember] = useState<number[]>();
  const [query, search] = useState('');
  const save = (next: Preset[]) => useLibrary.setState({ items: next });
  const encode = (presets: Preset[]) => JSON.stringify({ version: 1, presets });
  function apply(bands: number[]) {
    if (!device?.isConnected) return Alert.alert('Connect the selected earphones first');
    if (!eq.checkEqualizerSupport()) return Alert.alert('EQ unavailable');
    remember(current.bandLevels);
    const { minLevelMB, maxLevelMB } = useEqualizerStore.getState();
    useEqualizerStore.setState((s) => ({
      configs: {
        ...s.configs,
        [address]: {
          enabled: true,
          preset: 'Custom',
          bandLevels: bands.map((v) => Math.min(maxLevelMB, Math.max(minLevelMB, v))),
        },
      },
    }));
    if (!eq.applyToHardware(address)) Alert.alert('Could not apply EQ');
  }
  const field = {
    color: c.onSurface,
    backgroundColor: c.surfaceContainerHigh,
    borderRadius: 12,
    padding: 12,
    minHeight: 48,
  };
  const action = (title: string, run: () => void) => (
    <Pressable
      accessibilityRole="button"
      onPress={run}
      style={{ minHeight: 48, justifyContent: 'center', paddingHorizontal: 8 }}
    >
      <Text style={{ color: c.primary, fontWeight: '600' }}>{title}</Text>
    </Pressable>
  );
  return (
    <View style={{ gap: 10 }}>
      <Text style={{ color: c.onSurface }}>
        Current gain in dB · {current.bandLevels.map((v) => v / 100).join(' / ')}
      </Text>
      <Text style={{ color: c.onSurface }}>
        Adjust the bands for this pair and pin the curve to restore it after calibration on
        reconnect. Scheduled routines take priority. Android EQ affects the current media output.
      </Text>
      {action('Pin current tuning to this pair', () => pin([...current.bandLevels.slice(0, 5)]))}
      {device?.pairSound && (
        <>
          {action(
            'Restore pinned tuning · ' + device.pairSound.map((v) => v / 100).join(' / '),
            () => apply(device.pairSound!),
          )}
          {action('Remove reconnect tuning', () => pin())}
        </>
      )}
      <Svg height={90} width="100%" viewBox="0 0 300 90">
        <Polyline points="0,45 300,45" stroke={c.onSurfaceVariant} strokeWidth={1} />
        <Polyline
          points={current.bandLevels
            .map((v, i) =>
              [10 + (i * 280) / Math.max(1, current.bandLevels.length - 1), 45 - v / 40].join(','),
            )
            .join(' ')}
          stroke={c.primary}
          strokeWidth={3}
          fill="none"
        />
      </Svg>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {current.bandLevels.map((v, i) => (
          <View key={i}>
            {action('+1', () =>
              device?.isConnected
                ? eq.setDeviceBandLevel(address, i, v + 100)
                : Alert.alert('Connect this pair first'),
            )}
            <Text style={{ color: c.onSurface }}>{eq.bandFrequencies[i] ?? '?'}</Text>
            {action('-1', () =>
              device?.isConnected
                ? eq.setDeviceBandLevel(address, i, v - 100)
                : Alert.alert('Connect this pair first'),
            )}
          </View>
        ))}
      </View>
      {current.bandLevels.some((v) => v > 0) && (
        <Text style={{ color: c.onSurface }}>
          Boosts reduce headroom. Lower gain if you hear distortion.
        </Text>
      )}
      {undo && action('Swap previous / current tuning', () => apply(undo))}
      <TextInput
        style={field}
        placeholderTextColor={c.onSurfaceVariant}
        placeholder="New preset name"
        maxLength={48}
        value={name}
        onChangeText={setName}
      />
      {action('Save current five bands', () =>
        name.trim()
          ? save([{ name: name.trim(), bands: current.bandLevels.slice(0, 5) }, ...items])
          : Alert.alert('Enter a name'),
      )}
      <TextInput
        style={field}
        placeholderTextColor={c.onSurfaceVariant}
        placeholder="Filter presets"
        value={query}
        onChangeText={search}
      />
      {[...items, ...factory].map(
        (p, i) =>
          p.name.toLowerCase().includes(query.toLowerCase()) && (
            <View key={i} style={{ borderTopWidth: 1, borderColor: c.surfaceContainerHigh }}>
              {action('Apply · ' + p.name, () => apply(p.bands))}
              <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                {action('QR', () => setQr(encode([p])))}
                {action('Share', () => Share.share({ message: encode([p]) }))}
                {action('Copy', () =>
                  save([{ ...p, name: p.name.slice(0, 43) + ' copy' }, ...items]),
                )}
                {i < items.length && (
                  <>
                    {action('Rename', () =>
                      name.trim()
                        ? save(items.map((v, j) => (j === i ? { ...v, name: name.trim() } : v)))
                        : Alert.alert('Fill in the new preset name above'),
                    )}
                    {action('Remove', () => save(items.filter((_, j) => j !== i)))}
                  </>
                )}
              </View>
            </View>
          ),
      )}
      {qr !== '' && (
        <View style={{ alignItems: 'center' }}>
          <QRCode value={qr} size={190} quietZone={10} />
          {action('Close QR', () => setQr(''))}
        </View>
      )}
      {!!items.length &&
        action('Export saved presets', () => Share.share({ message: encode(items) }))}
      <TextInput
        multiline
        placeholder="Paste preset JSON"
        placeholderTextColor={c.onSurfaceVariant}
        style={field}
        value={json}
        maxLength={100000}
        onChangeText={setJson}
      />
      {action('Import into library', () => {
        try {
          save([...decode(json), ...items]);
          setJson('');
        } catch {
          Alert.alert('Invalid preset data');
        }
      })}
    </View>
  );
}
