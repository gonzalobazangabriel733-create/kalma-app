import { Capacitor, registerPlugin } from '@capacitor/core';

export interface NativePermissionStatus {
  isNativeAndroid: boolean;
  activityRecognition: boolean;
  accessibilityBlocker: boolean;
  notifications: boolean;
  hardwareStepSensorAvailable: boolean;
}

export interface NativeBlockerState {
  active: boolean;
  remainingMs: number;
  blockedPackages: string[];
  interceptionCount: number;
}

export interface KalmaNativePluginInterface {
  getPermissionStatus(): Promise<NativePermissionStatus>;
  requestStepPermission(): Promise<{ granted: boolean }>;
  getHardwareStepsToday(): Promise<{ steps: number; sensorAvailable: boolean }>;
  openAccessibilitySettings(): Promise<void>;
  requestNotificationPermission(): Promise<{ granted: boolean }>;
  startAppBlocker(options: {
    durationMinutes: number;
    appNames: string[];
  }): Promise<{ active: boolean; untilMs: number }>;
  stopAppBlocker(): Promise<{ active: boolean }>;
  getBlockerState(): Promise<NativeBlockerState>;
  scheduleDailyReminders(options: {
    enabled: boolean;
    morningTime: string;
    afternoonTime: string;
    nightTime: string;
  }): Promise<{ scheduled: boolean }>;
  setSystemBarTheme(options: {
    dark: boolean;
    pureBlack?: boolean;
  }): Promise<void>;
  vibrateLight(options?: { ms?: number }): Promise<void>;
}

const KalmaNativeRaw = registerPlugin<KalmaNativePluginInterface>('KalmaNative');

export function isNativeAndroidApp(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
}

export const kalmaNative = {
  isNative(): boolean {
    return isNativeAndroidApp();
  },

  async getPermissionStatus(): Promise<NativePermissionStatus> {
    if (!isNativeAndroidApp()) {
      return {
        isNativeAndroid: false,
        activityRecognition: false,
        accessibilityBlocker: false,
        notifications: false,
        hardwareStepSensorAvailable: false,
      };
    }
    try {
      return await KalmaNativeRaw.getPermissionStatus();
    } catch {
      return {
        isNativeAndroid: true,
        activityRecognition: false,
        accessibilityBlocker: false,
        notifications: false,
        hardwareStepSensorAvailable: false,
      };
    }
  },

  async requestStepPermission(): Promise<boolean> {
    if (!isNativeAndroidApp()) return false;
    try {
      const res = await KalmaNativeRaw.requestStepPermission();
      return Boolean(res.granted);
    } catch {
      return false;
    }
  },

  async getHardwareStepsToday(): Promise<{
    steps: number;
    sensorAvailable: boolean;
  } | null> {
    if (!isNativeAndroidApp()) return null;
    try {
      return await KalmaNativeRaw.getHardwareStepsToday();
    } catch {
      return null;
    }
  },

  async openAccessibilitySettings(): Promise<void> {
    if (!isNativeAndroidApp()) return;
    try {
      await KalmaNativeRaw.openAccessibilitySettings();
    } catch {
      // ignore
    }
  },

  async requestNotificationPermission(): Promise<boolean> {
    if (!isNativeAndroidApp()) return false;
    try {
      const res = await KalmaNativeRaw.requestNotificationPermission();
      return Boolean(res.granted);
    } catch {
      return false;
    }
  },

  async startAppBlocker(
    durationMinutes: number,
    appNames: string[]
  ): Promise<{ active: boolean; untilMs: number } | null> {
    if (!isNativeAndroidApp()) return null;
    try {
      return await KalmaNativeRaw.startAppBlocker({ durationMinutes, appNames });
    } catch {
      return null;
    }
  },

  async stopAppBlocker(): Promise<void> {
    if (!isNativeAndroidApp()) return;
    try {
      await KalmaNativeRaw.stopAppBlocker();
    } catch {
      // ignore
    }
  },

  async getBlockerState(): Promise<NativeBlockerState | null> {
    if (!isNativeAndroidApp()) return null;
    try {
      return await KalmaNativeRaw.getBlockerState();
    } catch {
      return null;
    }
  },

  async scheduleDailyReminders(options: {
    enabled: boolean;
    morningTime: string;
    afternoonTime: string;
    nightTime: string;
  }): Promise<boolean> {
    if (!isNativeAndroidApp()) return false;
    try {
      const res = await KalmaNativeRaw.scheduleDailyReminders(options);
      return Boolean(res.scheduled);
    } catch {
      return false;
    }
  },

  async setSystemBarTheme(dark: boolean, pureBlack = false): Promise<void> {
    if (!isNativeAndroidApp()) return;
    try {
      await KalmaNativeRaw.setSystemBarTheme({ dark, pureBlack });
    } catch {
      // ignore
    }
  },

  async vibrate(ms = 10): Promise<void> {
    if (isNativeAndroidApp()) {
      try {
        await KalmaNativeRaw.vibrateLight({ ms });
        return;
      } catch {
        // fallback below
      }
    }
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate?.(ms);
    }
  },
};
