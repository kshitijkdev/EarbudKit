import { openDatabaseSync } from 'expo-sqlite';
import { useDeviceStore } from '../store/deviceStore';
import { remind } from './reminders';
import { estimate, trends, type Reading } from './estimate';

let db: ReturnType<typeof openDatabaseSync> | undefined;
function database() {
  if (!db) {
    const next = openDatabaseSync('history.db');
    next.execSync(`CREATE TABLE IF NOT EXISTS events(device TEXT, at INTEGER, kind TEXT, level INTEGER);
      CREATE INDEX IF NOT EXISTS byDevice ON events(device,at);
      PRAGMA user_version = 1;`);
    db = next;
  }
  return db;
}
export function clearHistory(address: string) {
  database().runSync('DELETE FROM events WHERE device=?', address);
}
export function history(address: string) {
  return database()
    .getAllSync<Reading>(
      'SELECT at,kind,level FROM events WHERE device=? ORDER BY at DESC,rowid DESC LIMIT 250',
      address,
    )
    .reverse();
}
export function observeDevices() {
  return useDeviceStore.subscribe((state, prev) => {
    try {
      for (const key of Object.keys(prev.trackedDevices)) {
        if (!state.trackedDevices[key]) clearHistory(key);
      }
      for (const [key, d] of Object.entries(state.trackedDevices)) {
        const old = prev.trackedDevices[key];
        if (!old || old === d) continue;
        const kind =
          old.isConnected !== d.isConnected
            ? d.isConnected
              ? 'connected'
              : 'offline'
            : d.isConnected && d.batteryLevel !== old.batteryLevel
              ? 'battery'
              : null;
        if (!kind) continue;
        if (kind === 'battery' && d.chargeReminder) {
          const rows = history(key);
          const now = Date.now();
          const lead = d.chargeMinutes ?? 45;
          const current = estimate([...rows, { at: now, kind, level: d.batteryLevel }], now);
          const past = trends(rows);
          if (
            current &&
            current.minutes <= lead &&
            (estimate(rows, now)?.minutes ?? Infinity) > lead
          ) {
            void remind(
              'Plan a charge',
              'Estimated remaining battery is under ' + lead + ' minutes at the current rate.',
            );
          } else if (
            current &&
            past &&
            current.rate > past.rate * 1.5 &&
            (estimate(rows, now)?.rate ?? 0) <= past.rate * 1.5
          ) {
            void remind(
              'Faster battery drain',
              'Estimated drain exceeds the recent median by more than 50%.',
            );
          }
        }
        database().runSync(
          'INSERT INTO events VALUES(?,?,?,?)',
          key,
          Date.now(),
          kind,
          kind === 'battery' ? d.batteryLevel : null,
        );
        database().runSync(
          'DELETE FROM events WHERE device=? AND rowid NOT IN (SELECT rowid FROM events WHERE device=? ORDER BY rowid DESC LIMIT 2000)',
          key,
          key,
        );
      }
    } catch {
      console.warn('Device history unavailable');
    }
  });
}
