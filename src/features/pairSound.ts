import { useDeviceStore } from '../store/deviceStore';
import { useEqualizerStore } from '../store/equalizerStore';

export function restorePair(address: string) {
  const key = address.toUpperCase();
  const d = useDeviceStore.getState().trackedDevices[key];
  const curve = d?.pairSound;
  if (!d?.isConnected || !curve || curve.length !== 5) return false;
  if (!useEqualizerStore.getState().checkEqualizerSupport()) return false;
  const eq = useEqualizerStore.getState();
  useEqualizerStore.setState({
    configs: {
      ...eq.configs,
      [key]: {
        enabled: true,
        preset: 'Custom',
        bandLevels: curve.map((v) => Math.min(eq.maxLevelMB, Math.max(eq.minLevelMB, v))),
      },
    },
  });
  return eq.applyToHardware(key);
}
