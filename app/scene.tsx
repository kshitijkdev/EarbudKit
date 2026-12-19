import React from 'react';
import { useLocalSearchParams, router } from 'expo-router';
import { Text, View, Button } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useDeviceStore } from '../src/store/deviceStore';
import { useRules, describe, run } from '../src/features/Routines';
import { useTheme } from '../src/theme';

export default function Scene() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const rule = useRules((s) => s.rules.find((r) => r.id === id));
  const device = useDeviceStore((s) => (rule ? s.trackedDevices[rule.device] : undefined));
  const {
    theme: { colors: c },
  } = useTheme();
  const close = () => router.replace('/studio');
  return (
    <SafeAreaView style={{ backgroundColor: c.background, flex: 1 }}>
      <View style={{ padding: 24, gap: 18 }}>
        <Text style={{ color: c.onSurface, fontSize: 26 }}>Run saved scene?</Text>
        {device?.isConnected && rule?.enabled ? (
          <>
            <Text style={{ color: c.onSurface, fontSize: 18 }}>
              {device.nickname} · {describe(rule)}
            </Text>
            <Text style={{ color: c.onSurface }}>
              Run now overrides the schedule and changes system media volume.
            </Text>
            <Button
              title="Run now"
              onPress={() => {
                run(rule);
                close();
              }}
            />
          </>
        ) : (
          <Text style={{ color: c.onSurface }}>
            Connect the matching device and enable the saved rule first.
          </Text>
        )}
        <Button title="Cancel" onPress={close} />
      </View>
    </SafeAreaView>
  );
}
