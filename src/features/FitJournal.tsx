import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, Alert } from 'react-native';
import { useTheme } from '../theme';
import { useDeviceStore } from '../store/deviceStore';
import { summarizeFit, Trial } from './fitSummary';

export function FitJournal({ address }: { address: string }) {
  const {
    theme: { colors: c },
  } = useTheme();
  const d = useDeviceStore((s) => s.trackedDevices[address]);
  const [left, setLeft] = useState(d?.earNotes?.left ?? '');
  const [right, setRight] = useState(d?.earNotes?.right ?? '');
  const [minutes, duration] = useState('');
  const [note, write] = useState('');
  const [comfort, rate] = useState(0);
  const [seal, score] = useState(0);
  const [open, expand] = useState(false);
  const [history, show] = useState(false);
  const entries = d?.trials ?? [];
  const { today, pairs } = summarizeFit(entries, new Date());
  const update = (fn: (old: Trial[]) => Trial[]) =>
    useDeviceStore.setState((s) => {
      const device = s.trackedDevices[address];
      if (!device) return s;
      return {
        trackedDevices: {
          ...s.trackedDevices,
          [address]: { ...device, trials: fn(device.trials ?? []).slice(0, 100) },
        },
      };
    });
  function record() {
    if (
      !left ||
      !right ||
      !comfort ||
      !seal ||
      !/^\d{1,4}$/.test(minutes) ||
      Number(minutes) < 1 ||
      Number(minutes) > 1440
    )
      return Alert.alert(
        'Complete the session',
        'Choose both tips, rate comfort and seal and enter 1–1440 minutes.',
      );
    const entry = {
      left,
      right,
      comfort,
      seal,
      minutes: Number(minutes),
      note: note.trim(),
      at: Date.now(),
    };
    update((old) => [entry, ...old]);
    duration('');
    write('');
    rate(0);
    score(0);
    expand(false);
    show(true);
  }
  const text = (s: string) => (
    <Text style={{ color: c.onSurface, fontSize: 16, lineHeight: 23 }}>{s}</Text>
  );
  const button = (name: string, fn: () => void, selected = false, description = name) => (
    <Pressable
      key={name}
      accessibilityRole="button"
      accessibilityLabel={description}
      accessibilityState={{ selected }}
      onPress={fn}
      style={{
        borderWidth: 1,
        borderColor: selected ? c.primary : 'transparent',
        borderRadius: 16,
        minHeight: 48,
        minWidth: 48,
        padding: 10,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: c.surfaceContainerHigh,
      }}
    >
      {text((selected ? '✓ ' : '') + name)}
    </Pressable>
  );
  const options = (title: string, list: string[], current: string, choose: (v: string) => void) => (
    <View style={{ gap: 8 }}>
      {text(title)}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {list.map((v) => button(v, () => choose(v), v === current, title + ' ' + v))}
      </View>
    </View>
  );
  const field = {
    minHeight: 50,
    borderRadius: 14,
    padding: 12,
    color: c.onSurface,
    backgroundColor: c.surfaceContainerHigh,
  };
  const sizes = ['XS', 'S', 'M', 'L', 'XL', 'Fixed'];
  const stars = ['1', '2', '3', '4', '5'];
  return (
    <View style={{ gap: 12 }}>
      {text(today + ' min logged today · ' + entries.length + ' saved sessions')}
      {text(
        'Log actual listening time and compare tip combinations. Only your last 100 entries for this pair are kept on this phone.',
      )}
      {button(open ? 'Cancel' : 'Log a session', () => expand(!open))}
      {open && (
        <>
          {options('Left tip', sizes, left, setLeft)}
          {options('Right tip', sizes, right, setRight)}
          {options('Comfort · 1 poor to 5 excellent', stars, String(comfort), (v) =>
            rate(Number(v)),
          )}
          {options('Seal · 1 loose to 5 secure', stars, String(seal), (v) => score(Number(v)))}
          <TextInput
            accessibilityLabel="Minutes listened"
            keyboardType="number-pad"
            maxLength={4}
            style={field}
            value={minutes}
            onChangeText={duration}
            placeholder="Minutes listened"
            placeholderTextColor={c.onSurfaceVariant}
          />
          <TextInput
            accessibilityLabel="Session notes"
            multiline
            maxLength={300}
            style={field}
            value={note}
            onChangeText={write}
            placeholder="Optional notes, e.g. slipping during a run"
            placeholderTextColor={c.onSurfaceVariant}
          />
          {button('Save session', record)}
        </>
      )}
      {!!pairs.length && (
        <>
          {text('Left / right · average scores out of 5')}
          {pairs.map((p) => (
            <View key={p.label}>
              {text(
                p.label +
                  ' · Comfort ' +
                  p.comfort.toFixed(1) +
                  ' · Seal ' +
                  p.seal.toFixed(1) +
                  ' · n=' +
                  p.count,
              )}
            </View>
          ))}
          {button(history ? 'Hide history' : 'View sessions', () => show(!history))}
          {history &&
            entries.map((e) => (
              <View
                key={e.at}
                style={{
                  gap: 6,
                  borderTopWidth: 1,
                  borderColor: c.surfaceContainerHigh,
                  paddingTop: 12,
                }}
              >
                {text(
                  new Date(e.at).toLocaleString() +
                    ' · ' +
                    e.minutes +
                    ' min · ' +
                    e.left +
                    ' / ' +
                    e.right,
                )}
                {text('Comfort ' + e.comfort + ' · Seal ' + e.seal)}
                {!!e.note && text(e.note)}
                {button('Delete entry', () =>
                  Alert.alert('Delete this entry?', undefined, [
                    { text: 'Cancel' },
                    {
                      text: 'Delete',
                      style: 'destructive',
                      onPress: () => update((old) => old.filter((v) => v.at !== e.at)),
                    },
                  ]),
                )}
              </View>
            ))}
        </>
      )}
    </View>
  );
}
