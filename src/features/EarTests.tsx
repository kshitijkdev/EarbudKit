import React, { useState } from 'react';
import { Alert, Linking, View, Text, Pressable } from 'react-native';
import { earphoneTest } from '../../modules/earbud-native';
import { useDeviceStore } from '../store/deviceStore';
import { useTheme } from '../theme';

export type EarNotes = { balance?: number; left?: string; right?: string; delays?: number[] };
export function EarTests({
  address,
  mode,
  start,
  delay,
}: {
  address: string;
  mode: string;
  start: (s: string) => void;
  delay: number;
}) {
  const {
    theme: { colors: c },
  } = useTheme();
  const notes = useDeviceStore((s) => s.trackedDevices[address]?.earNotes) ?? {};
  const [tip, size] = useState('M');
  const [side, select] = useState<'left' | 'right'>('left');
  const [heard, mark] = useState(false);
  const save = (patch: EarNotes) =>
    useDeviceStore.setState((state) => {
      const d = state.trackedDevices[address];
      return d
        ? {
            trackedDevices: {
              ...state.trackedDevices,
              [address]: { ...d, earNotes: { ...d.earNotes, ...patch } },
            },
          }
        : state;
    });
  const balance = notes.balance ?? 0;
  const samples = notes.delays ?? [];
  const sorted = samples.slice().sort((a, b) => a - b);
  const text = (s: string) => (
    <Text style={{ color: c.onSurface, fontSize: 16, lineHeight: 23 }}>{s}</Text>
  );
  const button = (s: string, f: () => void) => (
    <Pressable
      key={s}
      accessibilityRole="button"
      disabled={!!mode}
      onPress={f}
      style={{
        minHeight: 48,
        padding: 12,
        borderRadius: 18,
        backgroundColor: c.surfaceContainerHigh,
        opacity: mode ? 0.5 : 1,
      }}
    >
      {text(s)}
    </Pressable>
  );
  const row = { flexDirection: 'row', flexWrap: 'wrap', gap: 6 } as const;
  const play = (test: string) => {
    if (!earphoneTest(address, test, balance)) {
      Alert.alert(
        'Route unavailable',
        'Select this pair as the Bluetooth media output. Android must expose its address.',
      );
      return false;
    }
    start(test);
    return true;
  };
  const find = (suffix: string) =>
    Alert.alert(
      'Remove both earbuds first',
      'Start at low volume. Three pulses will target one stereo channel. Mono playback or a single active bud can mix both channels.',
      [{ text: 'Cancel' }, { text: 'Play pulses', onPress: () => play('Locate' + suffix) }],
    );
  return (
    <View style={{ gap: 12 }}>
      {text('Find one earbud · connected stereo pair only')}
      <View style={row}>
        {button('Find left', () => find('L'))}
        {button('Find right', () => find('R'))}
      </View>
      {text(
        'Tip seal comparison · fit both tips and listen at low volume. Compare bass at the same volume. Record the most comfortable size with full bass on each side.',
      )}
      <View style={row}>
        {(['left', 'right'] as const).map((v) =>
          button((side === v ? '✓ ' : '') + v, () => {
            select(v);
            mark(false);
          }),
        )}
      </View>
      <View style={row}>
        {['XS', 'S', 'M', 'L', 'XL'].map((v) =>
          button((tip === v ? '✓ ' : '') + v, () => {
            size(v);
            mark(false);
          }),
        )}
      </View>
      {button('Test ' + side + ' bass', () => mark(play(side === 'left' ? 'FitL' : 'FitR')))}
      {heard &&
        button('Save preferred tip', () => {
          save({ [side]: tip });
          mark(false);
        })}
      {text('Preferred · Left ' + (notes.left ?? '—') + ' / Right ' + (notes.right ?? '—'))}
      {text(
        'Channel balance · ' +
          (balance === 0
            ? 'Center'
            : Math.abs(balance) + '% toward ' + (balance < 0 ? 'left' : 'right')) +
          '. Only the test tone changes. For all media use Android accessibility settings.',
      )}
      <View style={row}>
        {button('Left −10', () => save({ balance: Math.max(-100, balance - 10) }))}
        {button('Center', () => save({ balance: 0 }))}
        {button('Right +10', () => save({ balance: Math.min(100, balance + 10) }))}
      </View>
      {button('Compare balance', () => play('Balance'))}
      {button('Android accessibility', () =>
        Linking.sendIntent('android.settings.ACCESSIBILITY_SETTINGS').catch(() =>
          Alert.alert('Open Accessibility in Android Settings.'),
        ),
      )}
      {text(
        'Gaming delay · match Pulse and flash above on this audio output. Save three matches for a median. This is a manual estimate, including display and app delay.',
      )}
      {text(
        samples.length
          ? 'Matches · ' +
              samples.join(' / ') +
              ' ms' +
              (samples.length === 3 ? ' · Median ' + sorted[1] + ' ms' : '')
          : 'No matches saved',
      )}
      <View style={row}>
        {button('Save ' + delay + ' ms', () => save({ delays: [...samples.slice(-2), delay] }))}
        {button('Clear matches', () => save({ delays: [] }))}
      </View>
    </View>
  );
}
