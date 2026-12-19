import { scheduleNotificationAsync, getPermissionsAsync } from 'expo-notifications';
import { useDeviceStore } from '../store/deviceStore';
import { useStatsStore } from '../store/statsStore';

export async function remind(title: string, body: string) {
  try {
    if ((await getPermissionsAsync()).granted)
      await scheduleNotificationAsync({ content: { title, body }, trigger: null });
  } catch {
    console.warn('Reminder unavailable');
  }
}

export function observeReminders() {
  const sent = new Map<string, number>();
  const timer = setInterval(() => {
    for (const d of Object.values(useDeviceStore.getState().trackedDevices)) {
      const start = useStatsStore.getState().stats[d.address]?.sessionStartTimestamp;
      if (!d.isConnected || !start || !d.breakMinutes) {
        sent.delete(d.address);
        continue;
      }
      const interval = d.breakMinutes * 60000;
      const due = start + Math.floor((Date.now() - start) / interval) * interval;
      if (due > start && (sent.get(d.address) ?? 0) < due) {
        sent.set(d.address, due);
        void remind(
          'Time for a break?',
          'Connected for ' +
            Math.floor((due - start) / 60000) +
            ' minutes. Consider a short pause.',
        );
      }
    }
  }, 30000);
  return () => clearInterval(timer);
}
