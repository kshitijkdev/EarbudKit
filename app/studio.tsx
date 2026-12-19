import { Controls } from '../src/features/Controls';
import { Buds } from '../src/features/Buds';
import { useStudioLanguage } from '../src/features/studioLanguage';
import { Library } from '../src/features/Library';
import { Routines } from '../src/features/Routines';
import { AudioPanel } from '../src/features/AudioPanel';
import { ProfilePanel } from '../src/features/ProfilePanel';
import { Dashboard } from '../src/features/Dashboard';
import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View, Share } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useTheme } from '../src/theme';
import { useDeviceStore } from '../src/store/deviceStore';
import { useStatsStore, formatDuration } from '../src/store/statsStore';
import * as native from '../modules/earbud-native';
import { clearHistory, history } from '../src/features/history';
import { estimate, trends } from '../src/features/estimate';

export default function Studio() {
  const t = useStudioLanguage();
  const {
    theme: { colors: c },
  } = useTheme();
  const devices = useDeviceStore((s) => s.trackedDevices);
  const active = useDeviceStore((s) => s.activeDeviceAddress);
  const [selected, select] = useState('');
  const d = devices[selected] ?? devices[active ?? ''] ?? Object.values(devices)[0];
  const key = d?.address ?? '';
  const patch = (changes: Partial<typeof d>) =>
    useDeviceStore.setState((s) => ({
      trackedDevices: { ...s.trackedDevices, [key]: { ...s.trackedDevices[key], ...changes } },
    }));
  const stats = useStatsStore((s) => s.stats[key]);
  const [tick, refresh] = useState(0);
  React.useEffect(() => {
    const timer = setInterval(() => refresh((n) => n + 1), 60000);
    return () => clearInterval(timer);
  }, []);
  const [expandedLibrary, openLibrary] = useState(false);
  const [expanded, toggle] = useState(false);
  const now = Date.now();
  const rows = React.useMemo(() => {
    try {
      return history(key);
    } catch {
      return null;
    }
  }, [key, d, tick]);
  const typical = rows && trends(rows);
  const prediction = d?.isConnected && rows && estimate(rows, now);
  const year = new Date().getFullYear();
  const daily = stats?.dailySeconds ?? {};
  const days = Array.from({ length: 7 }, (_, i) => {
    const t = new Date();
    t.setDate(t.getDate() - 6 + i);
    return (
      daily[
        [t.getFullYear(), t.getMonth() + 1, t.getDate()]
          .map((n) => String(n).padStart(2, '0'))
          .join('-')
      ] ?? 0
    );
  });
  const annual = Object.entries(daily).reduce(
    (a, [date, v]) => (date.startsWith(year + '-') ? a + v : a),
    0,
  );
  const month = year + '-' + String(new Date().getMonth() + 1).padStart(2, '0');
  const monthly = Object.entries(daily).reduce(
    (a, [date, v]) => (date.startsWith(month) ? a + v : a),
    0,
  );
  const recap =
    'EarbudKit · ' +
    year +
    ' · ' +
    formatDuration(annual) +
    ' connected · ' +
    formatDuration(days.reduce((a, b) => a + b, 0)) +
    ' over the last week';
  const label = (value: string) => (
    <Text style={{ color: c.onSurface, fontSize: 16, lineHeight: 24 }}>{value}</Text>
  );
  const button = (name: string, action: () => void) => (
    <Pressable
      accessibilityRole="button"
      key={name}
      onPress={action}
      style={({ pressed }) => ({
        opacity: pressed ? 0.6 : 1,
        minHeight: 48,
        justifyContent: 'center',
        backgroundColor: c.surfaceContainerHigh,
        paddingHorizontal: 16,
        borderRadius: 24,
      })}
    >
      {label(t(name))}
    </Pressable>
  );
  const card = (title: string, children: React.ReactNode) => (
    <View
      key={title}
      style={{ backgroundColor: c.surfaceContainer, padding: 18, borderRadius: 20, gap: 12 }}
    >
      <Text style={{ color: c.onSurface, fontSize: 21, fontWeight: '700' }}>{t(title)}</Text>
      {children}
    </View>
  );
  const bar = (v: number, i: number) => (
    <View
      key={i}
      style={{ flex: 1, height: Math.max(2, 72 * v), borderRadius: 4, backgroundColor: c.primary }}
    />
  );
  const diagnostics = [
    native.hasBluetoothPermission()
      ? 'Bluetooth permission granted'
      : 'Allow nearby devices in Settings',
    native.isBluetoothEnabled() ? 'Bluetooth on' : 'Bluetooth off or inaccessible',
    native.isDeviceWatcherServiceRunning() ? 'Watcher running' : 'Watcher inactive',
    native.isEqualizerAvailable() ? 'EQ available' : 'EQ unavailable',
    d?.audioCodec || 'Codec unknown',
  ].join('\n');
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}>
        {button('Back', () => (router.canGoBack() ? router.back() : router.replace('/')))}
        <Text style={{ fontSize: 32, fontWeight: '800', color: c.onSurface }}>
          {t('Device Studio')}
        </Text>
        {Object.values(devices).map((item) => (
          <View key={item.address}>
            {button(
              (item === d ? '✓  ' : '') +
                (item.nickname || item.name) +
                (item.isConnected ? ' · Online' : ' · Offline'),
              () => select(item.address),
            )}
          </View>
        ))}
        {!d && label(t('Add a device in Devices to see its history.'))}
        <Dashboard>
          {d &&
            card(
              'Earphone batteries',
              <Buds key={key + String(d.isConnected)} address={key} connected={d.isConnected} />,
            )}
          {d && card('Noise and gesture controls', <Controls key={key} address={key} />)}
          {card(
            'Audio tests and sounds',
            <AudioPanel
              address={key}
              key={key + String(d?.isConnected)}
              connected={!!d?.isConnected}
            />,
          )}

          {d &&
            card(
              'Battery outlook',
              <>
                {label(
                  d.isConnected && d.batteryLevel != null
                    ? d.batteryLevel + '% reported'
                    : 'No live reading',
                )}
                {prediction
                  ? label(
                      'About ' +
                        formatDuration(prediction.minutes * 60) +
                        ' remaining at ' +
                        prediction.rate.toFixed(1) +
                        '% per hour · ' +
                        prediction.confidence +
                        ' confidence',
                    )
                  : label(
                      'Estimates need two recent drops over at least 30 minutes. Charging resets the estimate.',
                    )}
                <View style={{ flexDirection: 'row', gap: 3, alignItems: 'flex-end' }}>
                  {rows
                    ?.filter((r) => r.level != null)
                    .slice(-30)
                    .map((r, i) => bar(r.level! / 100, i))}
                </View>
                {label(
                  typical?.change != null
                    ? 'Estimated runtime change · ' +
                        typical.change +
                        '% between the earliest and latest three complete discharge periods in this timeline. Usage and volume also affect runtime.'
                    : 'Runtime trend needs six completed discharge periods. This is not a battery capacity measurement.',
                )}
                {button('Charging reminder lead · ' + (d.chargeMinutes ?? 45) + ' min', () =>
                  patch({ chargeMinutes: ((d.chargeMinutes ?? 45) % 90) + 15 }),
                )}
                {typical &&
                  label(
                    'Typical full charge · ' +
                      formatDuration(typical.fullMinutes * 60) +
                      ' based on ' +
                      typical.sessions +
                      ' past discharge periods',
                  )}
                {prediction &&
                  typical &&
                  prediction.rate > typical.rate * 1.5 &&
                  label('Drain is over 50% above your typical rate.')}
                {button(
                  'Charge and drain alerts · ' + (d.chargeReminder ? 'On' : 'Off'),
                  async () => {
                    if (!d.chargeReminder && !(await native.requestNotificationPermission()))
                      return Alert.alert('Allow notifications first');
                    patch({ chargeReminder: !d.chargeReminder });
                  },
                )}
                {label('Last 30 battery changes · oldest first')}
              </>,
            )}
          {d &&
            card(
              'Connection recap',
              <>
                {label(recap)}
                {label('This month · ' + formatDuration(monthly))}
                {!!stats?.sessionCount &&
                  label(
                    'All-time average · ' +
                      formatDuration(Math.round(stats.totalSeconds / stats.sessionCount)) +
                      ' · Longest tracked · ' +
                      (stats.longest ? formatDuration(stats.longest) : 'Unavailable'),
                  )}
                {label('Last 28 days · darker squares mean more time connected')}
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
                  {Array.from({ length: 28 }, (_, i) => {
                    const day = new Date();
                    day.setDate(day.getDate() - 27 + i);
                    const date = [day.getFullYear(), day.getMonth() + 1, day.getDate()]
                      .map((n) => String(n).padStart(2, '0'))
                      .join('-');
                    return (
                      <View
                        accessible
                        accessibilityLabel={date + ' ' + formatDuration(daily[date] ?? 0)}
                        key={i}
                        style={{
                          width: '12%',
                          height: 18,
                          borderRadius: 4,
                          backgroundColor: c.primary,
                          opacity: Math.min(1, 0.1 + (daily[date] ?? 0) / 10800),
                        }}
                      />
                    );
                  })}
                </View>
                <View style={{ flexDirection: 'row', gap: 6, alignItems: 'flex-end' }}>
                  {days.map((v, i) => bar(v / Math.max(1, ...days), i))}
                </View>
                {label('Seven days ending today · completed sessions')}
                {button(
                  'Connection break reminder · ' +
                    (d.breakMinutes ? d.breakMinutes + ' min' : 'Off'),
                  async () => {
                    const next = ((d.breakMinutes ?? 0) + 30) % 120;
                    if (next && !(await native.requestNotificationPermission()))
                      return Alert.alert('Allow notifications first');
                    patch({ breakMinutes: next });
                  },
                )}
                {button('Share recap', () => Share.share({ message: recap }))}
              </>,
            )}
          {d &&
            card(
              'Sound library',
              expandedLibrary ? (
                <>
                  <Library key={key} address={key} />
                  {button('Close library', () => openLibrary(false))}
                </>
              ) : (
                button('Browse and share presets', () => openLibrary(true))
              ),
            )}
          {d &&
            card('Connection routines', <Routines key={key} device={key} online={d.isConnected} />)}
          {d &&
            card(
              'Last seen',
              <>
                {label('Phone location at capture time. Accuracy varies.')}
                {button('Disconnect alert delay · ' + (d.delaySeconds ?? 0) + 's', () =>
                  patch({ delaySeconds: ((d.delaySeconds ?? 0) + 15) % 75 }),
                )}
                {button(
                  d.historyEnabled ? 'Disable and clear history' : 'Keep last 10 locations locally',
                  () => patch({ historyEnabled: !d.historyEnabled, checkpoints: [] }),
                )}
                {(d.historyEnabled ? d.checkpoints : d.lastLocation ? [d.lastLocation] : [])?.map(
                  (loc, i) => (
                    <View key={i}>
                      {label(
                        new Date(loc.timestamp).toLocaleString() +
                          ' · ' +
                          (loc.addressText ||
                            loc.latitude.toFixed(4) + ', ' + loc.longitude.toFixed(4)) +
                          (loc.accuracy != null ? ' ±' + Math.round(loc.accuracy) + ' m' : ''),
                      )}
                    </View>
                  ),
                )}
              </>,
            )}
          {d && card('Device passport and backup', <ProfilePanel key={key} device={d} />)}
          {d &&
            card(
              'Timeline',
              <>
                {rows?.length
                  ? rows
                      .slice(expanded ? -100 : -5)
                      .reverse()
                      .map((r, i) => (
                        <View key={i}>
                          {label(
                            new Date(r.at).toLocaleString() +
                              ' · ' +
                              (r.level == null ? r.kind : r.level + '%'),
                          )}
                        </View>
                      ))
                  : label(
                      rows ? 'Waiting for a connection or battery change' : 'Storage unavailable',
                    )}
                {button(expanded ? 'Show less' : 'Show up to 100', () => toggle(!expanded))}
                {button('Clear timeline', () =>
                  Alert.alert('Erase this device’s timeline?', undefined, [
                    { text: 'Cancel' },
                    {
                      text: 'Erase',
                      onPress: () => {
                        clearHistory(key);
                        refresh((n) => n + 1);
                      },
                    },
                  ]),
                )}
              </>,
            )}

          {card(
            'Diagnostics',
            <>
              {label(diagnostics)}
              {button('App permissions', native.openAppSettings)}
              {button('Bluetooth settings', native.openBluetoothSettings)}
              {button('Refresh', () => refresh((n) => n + 1))}
              {button('Share diagnostics without device names', () =>
                Share.share({ message: diagnostics }),
              )}
            </>,
          )}
        </Dashboard>
      </ScrollView>
    </SafeAreaView>
  );
}
