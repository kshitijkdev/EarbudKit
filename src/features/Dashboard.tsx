import { useStudioPreferences, useStudioLanguage } from './studioLanguage';
import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../theme';

const useLayout = create<{ order: string[]; hidden: string[] }>()(
  persist(() => ({ order: [] as string[], hidden: [] as string[] }), {
    name: 'studio-layout',
    version: 1,
    storage: createJSONStorage(() => AsyncStorage),
  }),
);
export function Dashboard({ children }: { children: React.ReactNode }) {
  const t = useStudioLanguage();
  const { language, intro } = useStudioPreferences();
  const caption = (name: string) => t(name.replace(/^.*?\$/, ''));
  const [query, search] = useState('');
  const [editing, toggle] = useState(false);
  const { order, hidden } = useLayout();
  const {
    theme: { colors: c },
  } = useTheme();
  const cards = React.Children.toArray(children).filter(React.isValidElement);
  const names = cards.map((v) => String(v.key));
  const sorted = [
    ...order.filter((n) => names.includes(n)),
    ...names.filter((n) => !order.includes(n)),
  ];
  const button = (title: string, action: () => void) => (
    <Pressable
      accessibilityRole="button"
      onPress={action}
      style={{ minHeight: 48, padding: 10, justifyContent: 'center' }}
    >
      <Text style={{ color: c.primary, fontWeight: '700' }}>{t(title)}</Text>
    </Pressable>
  );
  return (
    <View style={{ gap: 14 }}>
      {(editing || intro) &&
        button('Navigation · ' + ['English', 'Español', 'हिन्दी'][language], () =>
          useStudioPreferences.setState({ language: (language + 1) % 3 }),
        )}
      {intro && (
        <View style={{ padding: 16, borderRadius: 18, backgroundColor: c.surfaceContainer }}>
          <Text style={{ color: c.onSurface, lineHeight: 23 }}>
            {t(
              'Choose a device above. Try audio at low volume, then customize which cards appear. Data stays local unless you share it.',
            )}
          </Text>
          {button('Done', () => useStudioPreferences.setState({ intro: false }))}
        </View>
      )}
      <TextInput
        accessibilityLabel={t('Search dashboard')}
        placeholder={t('Search dashboard')}
        placeholderTextColor={c.onSurfaceVariant}
        style={{
          padding: 14,
          minHeight: 48,
          borderRadius: 18,
          color: c.onSurface,
          backgroundColor: c.surfaceContainer,
        }}
        value={query}
        onChangeText={search}
      />
      {button(editing ? 'Done' : 'Customize dashboard', () => toggle(!editing))}
      {sorted.map((name, i) => {
        if (editing)
          return (
            <View
              key={name}
              style={{ backgroundColor: c.surfaceContainer, padding: 12, borderRadius: 16 }}
            >
              <Text style={{ color: c.onSurface, fontWeight: '700' }}>{caption(name)}</Text>
              <View style={{ flexDirection: 'row' }}>
                {button(hidden.includes(name) ? 'Show' : 'Hide', () =>
                  useLayout.setState({
                    hidden: hidden.includes(name)
                      ? hidden.filter((n) => n !== name)
                      : [...hidden, name],
                  }),
                )}
                {i > 0 &&
                  button('Move up', () => {
                    const next = [...sorted];
                    next.splice(i, 1);
                    next.splice(i - 1, 0, name);
                    useLayout.setState({ order: next });
                  })}
              </View>
            </View>
          );
        return !hidden.includes(name) &&
          caption(name).toLowerCase().includes(query.trim().toLowerCase())
          ? cards[names.indexOf(name)]
          : null;
      })}
      {editing && button('Reset layout', () => useLayout.setState({ order: [], hidden: [] }))}
    </View>
  );
}
