import React, { useEffect, useState } from 'react';
import { AppState, Text, View, Pressable, Alert } from 'react-native';
import { useTheme } from '../theme';
import { studioAudio } from '../../modules/earbud-native';
export function AudioPanel({ connected }: { connected: boolean }) {
  const {
    theme: { colors: c },
  } = useTheme();
  const [mode, set] = useState('');
  const [delay, adjust] = useState(0);
  const [flash, light] = useState(false);
  const [focusUntil, focus] = useState(0);
  const [remaining, count] = useState(0);
  useEffect(() => {
    if (!focusUntil) return;
    const timer = setInterval(() => {
      const left = Math.ceil((focusUntil - Date.now()) / 1000);
      if (left <= 0) {
        stop();
        Alert.alert('Focus complete');
      } else count(left);
    }, 1000);
    return () => clearInterval(timer);
  }, [focusUntil]);
  useEffect(() => {
    if (mode !== 'Pulse') return;
    let off: ReturnType<typeof setTimeout>;
    let tick: ReturnType<typeof setInterval>;
    const blink = () => {
      light(true);
      off = setTimeout(() => light(false), 125);
    };
    const start = setTimeout(() => {
      blink();
      tick = setInterval(blink, 1000);
    }, delay);
    return () => {
      clearInterval(tick);
      clearTimeout(start);
      clearTimeout(off);
      light(false);
    };
  }, [mode, delay]);
  function stop() {
    focus(0);
    studioAudio('stop');
    set('');
  }
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (s) => {
      if (s !== 'active') stop();
    });
    return () => {
      subscription.remove();
      studioAudio('stop');
    };
  }, []);
  useEffect(() => {
    if (!mode) return;
    const timer = setTimeout(
      stop,
      mode === 'Sweep' ? 8000 : ['Rain', 'White', 'Brown', 'Ocean'].includes(mode) ? 1800000 : 3000,
    );
    return () => clearTimeout(timer);
  }, [mode]);
  const modes = [
    'Left',
    'Right',
    'Pan',
    'Mono',
    'Phase',
    'Bass',
    'Sweep',
    'Pulse',
    'White',
    'Brown',
    'Rain',
    'Ocean',
  ];
  return (
    <View style={{ gap: 12 }}>
      <Text style={{ color: c.onSurface }}>
        Lower media volume first. Audio plays on the current system output. Compare Mono and Phase
        for polarity, or Bass for fit and rattles. Noise and nature sounds run for up to 30 minutes.
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {modes.map((m) => (
          <Pressable
            key={m}
            accessibilityRole="button"
            disabled={!!mode}
            onPress={() => (studioAudio(m) ? set(m) : Alert.alert('Audio output unavailable'))}
            style={{
              minHeight: 48,
              padding: 14,
              borderRadius: 20,
              backgroundColor: c.surfaceContainerHigh,
            }}
          >
            <Text style={{ color: c.onSurface }}>{m}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={{ color: c.onSurface }}>
        Pulse sync · visual delay {delay} ms. Adjust before testing until flash and pulse coincide.
        This includes app timing.
      </Text>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        {[-25, 25].map((step) => (
          <Pressable
            key={step}
            accessibilityRole="button"
            disabled={!!mode}
            style={{ minHeight: 48, minWidth: 56, justifyContent: 'center' }}
            onPress={() => adjust(Math.max(0, Math.min(750, delay + step)))}
          >
            <Text style={{ color: c.primary }}>{step > 0 ? '+25' : '-25'} ms</Text>
          </Pressable>
        ))}
        <View
          style={{
            height: 32,
            width: 32,
            borderRadius: 16,
            backgroundColor: flash ? c.primary : c.surfaceContainerHigh,
          }}
        />
      </View>
      {connected && !mode && (
        <Pressable
          accessibilityRole="button"
          style={{ minHeight: 48 }}
          onPress={() =>
            Alert.alert(
              'Are both earbuds out of your ears?',
              'Confirm the current audio route. Three soft pulses will play on the system output.',
              [
                { text: 'Cancel' },
                {
                  text: 'Play locator',
                  onPress: () => {
                    if (studioAudio('Pulse')) set('Pulse');
                  },
                },
              ],
            )
          }
        >
          <Text style={{ color: c.primary }}>Find by sound</Text>
        </Pressable>
      )}
      {!mode && (
        <Pressable
          accessibilityRole="button"
          style={{ minHeight: 48 }}
          onPress={() => {
            if (studioAudio('Rain')) {
              count(1500);
              focus(Date.now() + 1500000);
              set('Rain');
            }
          }}
        >
          <Text style={{ color: c.primary }}>Start 25-minute rain focus session</Text>
        </Pressable>
      )}
      {!!focusUntil && (
        <Text style={{ color: c.onSurface }}>
          Focus · {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}
        </Text>
      )}
      {mode !== '' && (
        <Pressable
          accessibilityRole="button"
          onPress={stop}
          style={{ minHeight: 52, padding: 15, backgroundColor: c.primary, borderRadius: 24 }}
        >
          <Text style={{ color: 'white', fontWeight: '700' }}>Stop {mode}</Text>
        </Pressable>
      )}
    </View>
  );
}
