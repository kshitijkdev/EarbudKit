import { useEffect } from 'react';
import { observeDevices } from '../src/features/history';
import { useDeviceStore } from '../src/store/deviceStore';
import { publishWidget } from '../modules/earbud-native';
import { AppState } from 'react-native';
import { observeReminders } from '../src/features/reminders';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider, useTheme } from '../src/theme';

function RootLayoutInner() {
  useEffect(observeDevices, []);
  useEffect(observeReminders, []);
  const summary = useDeviceStore((s) =>
    Object.values(s.trackedDevices)
      .filter((d) => d.isConnected)
      .map(
        (d) =>
          (d.nickname || d.name) +
          '  ' +
          (d.batteryLevel == null ? 'Connected' : d.batteryLevel + '%'),
      )
      .join('\n'),
  );
  useEffect(() => {
    const update = () => publishWidget(summary || 'No connected devices');
    update();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') update();
    });
    return () => sub.remove();
  }, [summary]);
  const { theme } = useTheme();

  return (
    <>
      <StatusBar style={theme.dark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="stats" />
        <Stack.Screen name="showcase" options={{ presentation: 'modal' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <RootLayoutInner />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
