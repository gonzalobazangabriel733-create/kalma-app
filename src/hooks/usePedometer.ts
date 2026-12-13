import { useCallback, useEffect, useRef, useState } from 'react';

export type SensorStatus =
  | 'idle'
  | 'requesting'
  | 'listening'
  | 'denied'
  | 'unsupported';

interface DeviceMotionEventWithPermission {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

interface GenericAccelerometer {
  x?: number;
  y?: number;
  z?: number;
  addEventListener: (type: string, listener: () => void) => void;
  start: () => void;
  stop: () => void;
}

declare global {
  interface Window {
    Accelerometer?: new (options?: { frequency?: number }) => GenericAccelerometer;
    LinearAccelerationSensor?: new (options?: {
      frequency?: number;
    }) => GenericAccelerometer;
  }
}

interface UsePedometerOptions {
  onStepsDetected: (deltaSteps: number) => void;
}

export function usePedometer({ onStepsDetected }: UsePedometerOptions) {
  const [status, setStatus] = useState<SensorStatus>('idle');
  const [keepAwake, setKeepAwake] = useState(false);
  const [statusHint, setStatusHint] = useState<string>('');

  const onStepsRef = useRef(onStepsDetected);
  useEffect(() => {
    onStepsRef.current = onStepsDetected;
  }, [onStepsDetected]);

  // Biomechanical gait filter state
  const gravityRef = useRef<{ x: number; y: number; z: number } | null>(null);
  const smoothBufferRef = useRef<number[]>([]);
  const aboveThresholdRef = useRef(false);
  const lastStepTimeRef = useRef(0);
  const pendingFirstStepRef = useRef(false);
  const sampleReceivedRef = useRef(false);

  const genericSensorRef = useRef<GenericAccelerometer | null>(null);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);

  const processAccelerationSample = useCallback(
    (ax: number, ay: number, az: number, isLinearOnly: boolean) => {
      sampleReceivedRef.current = true;

      let lx = ax;
      let ly = ay;
      let lz = az;

      if (!isLinearOnly) {
        if (!gravityRef.current) {
          gravityRef.current = { x: ax, y: ay, z: az };
          return;
        }
        const alpha = 0.88;
        const g = gravityRef.current;
        g.x = alpha * g.x + (1 - alpha) * ax;
        g.y = alpha * g.y + (1 - alpha) * ay;
        g.z = alpha * g.z + (1 - alpha) * az;
        lx = ax - g.x;
        ly = ay - g.y;
        lz = az - g.z;
      }

      const mag = Math.hypot(lx, ly, lz);
      const buf = smoothBufferRef.current;
      buf.push(mag);
      if (buf.length > 4) buf.shift();
      const smoothed = buf.reduce((acc, v) => acc + v, 0) / buf.length;

      // Walking step cadence thresholds (m/s^2)
      const UPPER_THRESHOLD = 1.45;
      const LOWER_RESET = 0.85;
      const MIN_STEP_INTERVAL_MS = 310; // ~193 spm max
      const MAX_RHYTHM_GAP_MS = 2200; // 2 consecutive steps within 2.2s confirms real walking

      const now = performance.now();

      if (!aboveThresholdRef.current && smoothed > UPPER_THRESHOLD) {
        aboveThresholdRef.current = true;
        const elapsed = now - lastStepTimeRef.current;

        if (elapsed >= MIN_STEP_INTERVAL_MS) {
          if (lastStepTimeRef.current > 0 && elapsed <= MAX_RHYTHM_GAP_MS) {
            if (pendingFirstStepRef.current) {
              pendingFirstStepRef.current = false;
              onStepsRef.current(2);
            } else {
              onStepsRef.current(1);
            }
          } else {
            // Buffer first isolated jolt until a second rhythmic step confirms walking
            pendingFirstStepRef.current = true;
          }
          lastStepTimeRef.current = now;
        }
      } else if (aboveThresholdRef.current && smoothed < LOWER_RESET) {
        aboveThresholdRef.current = false;
      }
    },
    []
  );

  const releaseWakeLock = useCallback(async () => {
    if (wakeLockRef.current) {
      try {
        await wakeLockRef.current.release();
      } catch {
        // Ignore wake lock release error
      }
      wakeLockRef.current = null;
    }
  }, []);

  const acquireWakeLock = useCallback(async () => {
    if ('wakeLock' in navigator) {
      try {
        wakeLockRef.current = await navigator.wakeLock.request('screen');
      } catch {
        // Wake lock optional if battery saver blocks it
      }
    }
  }, []);

  const stopPedometer = useCallback(() => {
    if (genericSensorRef.current) {
      try {
        genericSensorRef.current.stop();
      } catch {
        // Ignore
      }
      genericSensorRef.current = null;
    }
    void releaseWakeLock();
    setKeepAwake(false);
    setStatus('idle');
    setStatusHint('');
  }, [releaseWakeLock]);

  const startPedometer = useCallback(async () => {
    setStatus('requesting');
    setStatusHint('');
    sampleReceivedRef.current = false;
    gravityRef.current = null;
    smoothBufferRef.current = [];
    pendingFirstStepRef.current = false;

    // 1. iOS / WebKit explicit motion permission prompt (must run inside click gesture)
    const Dme = (
      typeof DeviceMotionEvent !== 'undefined' ? DeviceMotionEvent : undefined
    ) as unknown as DeviceMotionEventWithPermission | undefined;

    if (Dme && typeof Dme.requestPermission === 'function') {
      try {
        const res = await Dme.requestPermission();
        if (res !== 'granted') {
          setStatus('denied');
          setStatusHint(
            'Permiso de movimiento rechazado. Habilitalo en la configuración del navegador.'
          );
          return false;
        }
      } catch {
        setStatus('denied');
        setStatusHint(
          'No se pudo obtener permiso de sensores. Verificá los permisos del sitio.'
        );
        return false;
      }
    }

    // 2. Chromium / Android (Samsung Galaxy S25 Ultra Chrome & Samsung Internet) Permissions API check
    if (navigator.permissions && typeof navigator.permissions.query === 'function') {
      try {
        const perm = await navigator.permissions.query({
          name: 'accelerometer' as PermissionName,
        });
        if (perm.state === 'denied') {
          setStatus('denied');
          setStatusHint(
            'Sensores bloqueados para este sitio. Tocá el candado en la barra de Chrome → Permisos → Sensores de movimiento.'
          );
          return false;
        }
      } catch {
        // Browser doesn't support querying 'accelerometer' by name; proceed to attach sensor
      }
    }

    // 3. Try Chromium Generic Sensor API (LinearAccelerationSensor / Accelerometer) if available
    let usingGenericSensor = false;
    const SensorCtor = window.LinearAccelerationSensor || window.Accelerometer;
    const isLinear = Boolean(window.LinearAccelerationSensor);

    if (SensorCtor) {
      try {
        const sensor = new SensorCtor({ frequency: 30 });
        sensor.addEventListener('reading', () => {
          processAccelerationSample(
            sensor.x ?? 0,
            sensor.y ?? 0,
            sensor.z ?? 0,
            isLinear
          );
        });
        sensor.addEventListener('error', () => {
          // Fallback to window devicemotion listener automatically
        });
        sensor.start();
        genericSensorRef.current = sensor;
        usingGenericSensor = true;
      } catch {
        usingGenericSensor = false;
      }
    }

    if (!usingGenericSensor && typeof window.DeviceMotionEvent === 'undefined') {
      setStatus('unsupported');
      setStatusHint(
        'Este navegador o dispositivo no cuenta con acelerómetro disponible.'
      );
      return false;
    }

    setStatus('listening');
    return true;
  }, [processAccelerationSample]);

  // Attach fallback devicemotion event listener whenever status === 'listening' and Generic Sensor isn't emitting
  useEffect(() => {
    if (status !== 'listening') return;

    const handleMotion = (event: DeviceMotionEvent) => {
      // Skip duplicate processing if Generic Sensor API is already actively delivering samples
      if (genericSensorRef.current && sampleReceivedRef.current) return;

      const lin = event.acceleration;
      if (
        lin &&
        typeof lin.x === 'number' &&
        typeof lin.y === 'number' &&
        typeof lin.z === 'number'
      ) {
        processAccelerationSample(lin.x, lin.y, lin.z, true);
        return;
      }

      const acc = event.accelerationIncludingGravity;
      if (
        acc &&
        typeof acc.x === 'number' &&
        typeof acc.y === 'number' &&
        typeof acc.z === 'number'
      ) {
        processAccelerationSample(acc.x, acc.y, acc.z, false);
      }
    };

    window.addEventListener('devicemotion', handleMotion, { passive: true });

    const verifyTimer = window.setTimeout(() => {
      if (!sampleReceivedRef.current) {
        setStatusHint(
          'Esperando movimiento del teléfono (en PC sin sensores podés cargar o sumar pasos manualmente).'
        );
      } else {
        setStatusHint('');
      }
    }, 2000);

    return () => {
      window.removeEventListener('devicemotion', handleMotion);
      window.clearTimeout(verifyTimer);
    };
  }, [status, processAccelerationSample]);

  const toggleKeepAwake = useCallback(async () => {
    if (keepAwake) {
      await releaseWakeLock();
      setKeepAwake(false);
    } else {
      await acquireWakeLock();
      setKeepAwake(true);
    }
  }, [keepAwake, acquireWakeLock, releaseWakeLock]);

  return {
    sensorStatus: status,
    sensorHint: statusHint,
    keepAwake,
    startPedometer,
    stopPedometer,
    toggleKeepAwake,
  };
}
