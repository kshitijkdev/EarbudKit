import React, { useState } from 'react';
import { View, Text, Pressable, Alert } from 'react-native';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setMediaVolume } from '../../modules/earbud-native';
import { useTheme } from '../theme';
import { useSleepTimerStore } from '../store/sleepTimerStore';
import { useEqualizerStore } from '../store/equalizerStore';
import { matches, Rule, winner } from './rules';

type State = { rules: Rule[]; log: { device: string; message: string }[] };
export const useRules = create<State>()(
  persist(() => ({ rules: [] as Rule[], log: [] as State['log'] }), {
    name: 'studio-rules',
    version: 1,
    storage: createJSONStorage(() => AsyncStorage),
  }),
);
export function describe(r: Rule) {
  return (
    (r.weekend ? 'Weekends' : 'Daily') +
    ' · ' +
    r.start +
    ':00 to ' +
    r.end +
    ':00 · ' +
    r.eq +
    ' · ' +
    r.volume +
    '%' +
    (r.minutes ? ' · ' + r.minutes + ' min' : '')
  );
}
export function run(r: Rule) {
  const at = Date.now();
  useRules.setState((s) => ({
    rules: s.rules.map((item) => (item.id === r.id ? { ...item, last: at } : item)),
  }));
  const volume = setMediaVolume(r.volume);
  const eq = useEqualizerStore.getState();
  const supported = eq.checkEqualizerSupport();
  if (supported) {
    eq.setDevicePreset(r.device, r.eq);
    eq.setDeviceEqEnabled(r.device, true);
  }
  if (r.minutes) useSleepTimerStore.getState().startTimer(r.minutes);
  const message =
    new Date(at).toLocaleString() +
    ' · ' +
    describe(r) +
    (volume ? '' : ' · Volume failed') +
    (supported ? '' : ' · EQ unavailable');
  useRules.setState((s) => ({ log: [{ device: r.device, message }, ...s.log].slice(0, 50) }));
}
export function onConnect(device: string) {
  const r = winner(useRules.getState().rules, device.toUpperCase(), new Date());
  if (r) run(r);
}
export function Routines({ device, online }: { device: string; online: boolean }) {
  const { rules, log } = useRules();
  const {
    theme: { colors: c },
  } = useTheme();
  const [draft, set] = useState<Rule>({
    id: '',
    device,
    enabled: true,
    start: 22,
    end: 6,
    weekend: false,
    volume: 25,
    minutes: 0,
    last: 0,
    eq: 'Flat',
  });
  const put = (next: Rule[]) => useRules.setState({ rules: next });
  const text = (s: string) => <Text style={{ color: c.onSurface, lineHeight: 22 }}>{s}</Text>;
  const button = (s: string, fn: () => void) => (
    <Pressable
      accessibilityRole="button"
      style={{ minHeight: 48, padding: 10, justifyContent: 'center' }}
      onPress={fn}
    >
      <Text style={{ color: c.primary, fontWeight: '600' }}>{s}</Text>
    </Pressable>
  );
  const row = { flexDirection: 'row', flexWrap: 'wrap' } as const;
  const choices: Rule['eq'][] = ['Flat', 'Vocal', 'Bass Boost', 'Treble'];
  const now = new Date();
  const eligible = rules.filter((r) => matches(r, device, now));
  const first = winner(rules, device, now);
  return (
    <View style={{ gap: 8 }}>
      {text(
        'On connect, the first match overrides standard volume and EQ actions. One minute cooldown. Equal hours cover all day.',
      )}
      {text(describe(draft))}
      <View style={row}>
        {button('Start +1h', () => set({ ...draft, start: (draft.start + 1) % 24 }))}
        {button('End +1h', () => set({ ...draft, end: (draft.end + 1) % 24 }))}
        {button('Toggle weekends', () => set({ ...draft, weekend: !draft.weekend }))}
        {button('Volume −', () => set({ ...draft, volume: Math.max(0, draft.volume - 5) }))}
        {button('Volume +', () => set({ ...draft, volume: Math.min(100, draft.volume + 5) }))}
        {button('Change EQ', () =>
          set({ ...draft, eq: choices[(choices.indexOf(draft.eq) + 1) % choices.length] }),
        )}
        {button('Timer +15m', () => set({ ...draft, minutes: (draft.minutes + 15) % 75 }))}
        {button('Save rule', () => put([...rules, { ...draft, id: String(Date.now()) }]))}
      </View>
      {text(
        eligible.length +
          ' matches now' +
          (eligible.length > 1 ? ' · priority conflict' : '') +
          (first ? ' · Would run ' + describe(first) : ' · No action'),
      )}
      {rules
        .filter((r) => r.device === device)
        .map((r) => (
          <View key={r.id}>
            {text(describe(r))}
            <Text selectable style={{ color: c.onSurfaceVariant }}>
              Tasker URI · earbudkit:///scene?id={r.id}
            </Text>
            <View style={row}>
              {button(r.enabled ? 'Disable' : 'Enable', () =>
                put(rules.map((v) => (v === r ? { ...v, enabled: !r.enabled } : v))),
              )}
              {button('Make first', () => put([r, ...rules.filter((v) => v !== r)]))}
              {online &&
                button('Run now', () =>
                  Alert.alert('Apply scene?', describe(r), [
                    { text: 'Cancel' },
                    { text: 'Run', onPress: () => run(r) },
                  ]),
                )}
              {button('Delete', () => put(rules.filter((v) => v !== r)))}
            </View>
          </View>
        ))}
      {log
        .filter((v) => v.device === device)
        .slice(0, 5)
        .map((v, i) => (
          <View key={i}>{text(v.message)}</View>
        ))}
    </View>
  );
}
