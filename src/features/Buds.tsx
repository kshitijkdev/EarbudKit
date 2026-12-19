import React, { useEffect, useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import Svg, { Path, Circle, Rect, G } from 'react-native-svg';
import { budBatteries } from '../../modules/earbud-native';
import { useTheme } from '../theme';
import { identify, parts, difference, Part } from './budLevels';

export function Buds({ address, connected }: { address: string; connected: boolean }) {
  const {
    theme: { colors: c },
  } = useTheme();
  const [rows, save] = useState<{ label: string; percent: number; part?: Part }[]>([]);
  const [status, message] = useState('');
  const [busy, setBusy] = useState(false);
  const [at, stamp] = useState(0);
  useEffect(() => {
    if (!at) return;
    const timeout = setTimeout(() => {
      save([]);
      message('Snapshot expired. Refresh to compare batteries.');
    }, 300000);
    return () => clearTimeout(timeout);
  }, [at]);
  async function refresh() {
    setBusy(true);
    save([]);
    try {
      const result = await budBatteries(address);
      save(result.map((r) => ({ ...r, part: identify(r.label) })));
      stamp(Date.now());
      message(
        result.length
          ? 'Snapshot · ' +
              new Date().toLocaleTimeString() +
              ' · Tap a reading to change its label for this snapshot.'
          : 'No readable BLE battery feeds. Check the combined battery below.',
      );
    } catch {
      message('Battery service unavailable.');
    } finally {
      setBusy(false);
    }
  }
  function value(part: Part) {
    const matches = rows.filter((r) => r.part === part);
    return matches.length === 1 ? matches[0].percent : undefined;
  }
  const gap = difference(value('Left'), value('Right'));
  const text = { color: c.onSurface, fontSize: 16, lineHeight: 23 };
  return (
    <View style={{ gap: 12 }}>
      <Svg height={90} width="100%" viewBox="0 0 300 90">
        {[0, 1].map((i) => (
          <G key={i} transform={i ? 'translate(200 0) scale(-1 1)' : 'translate(0 0)'}>
            <Rect x={45} y={30} width={15} height={49} rx={8} fill={c.onSurface} />
            <Path
              d="M30 21 Q34 9 53 12 Q77 14 78 32 Q76 52 53 50 Q28 49 30 21"
              fill={c.onSurface}
            />
            <Circle cx={66} cy={31} r={7} fill={c.surfaceContainer} />
            <Circle cx={52} cy={70} r={3} fill={c.primary} />
          </G>
        ))}
        <Rect x={211} y={22} width={78} height={54} rx={20} fill={c.onSurface} />
        <Path d="M211 43 H289" stroke={c.surfaceContainer} strokeWidth={3} />
        <Circle cx={250} cy={56} r={3} fill={c.primary} />
      </Svg>
      <View style={{ flexDirection: 'row' }}>
        {parts.map((p) => (
          <Text key={p} style={[text, { flex: 1, textAlign: 'center' }]}>
            {p}
            {'\n'}
            {value(p) == null ? '—' : value(p) + '%'}
          </Text>
        ))}
      </View>
      {gap != null && (
        <Text style={text}>
          {gap >= 15 ? 'Uneven charge · ' : ''}
          {gap} percentage points apart.{' '}
          {gap >= 15 ? 'Check both charging contacts and compare after a full charge.' : ''}
        </Text>
      )}
      <Text style={text}>
        {connected
          ? status ||
            'Separate levels require a readable Bluetooth LE battery service. Unreported components stay blank.'
          : 'Connect this pair to check batteries.'}
      </Text>
      {rows.map((r, i) => (
        <Pressable
          key={i}
          accessibilityRole="button"
          style={{ minHeight: 48, justifyContent: 'center' }}
          onPress={() =>
            save(
              rows.map((v, j) =>
                i === j ? { ...v, part: v.part ? parts[parts.indexOf(v.part) + 1] : parts[0] } : v,
              ),
            )
          }
        >
          <Text style={text}>
            {r.label || 'Feed ' + (i + 1)} · {r.percent}% → {r.part ?? 'Unassigned'}
          </Text>
        </Pressable>
      ))}
      {connected && (
        <Pressable
          disabled={busy}
          accessibilityRole="button"
          onPress={refresh}
          style={{ padding: 14, backgroundColor: c.surfaceContainerHigh, borderRadius: 22 }}
        >
          <Text style={text}>{busy ? 'Reading battery service…' : 'Read earbud batteries'}</Text>
        </Pressable>
      )}
    </View>
  );
}
