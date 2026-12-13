import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Check,
  Download,
  Footprints,
  Lock,
  Moon,
  Shield,
  Smartphone,
  Sun,
  Upload,
  User,
} from 'lucide-react';
import type { KalmaState, ReminderSettings, ThemePreference } from '../types';
import {
  kalmaNative,
  type NativePermissionStatus,
} from '../native/kalmaNative';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface SettingsModalProps {
  state: KalmaState;
  installPrompt: BeforeInstallPromptEvent | null;
  onClose: () => void;
  onSetThemePreference: (theme: ThemePreference) => void;
  onUpdateUserName: (name: string) => void;
  onUpdateReminders: (reminders: ReminderSettings) => void;
  onRequestStepSensor: () => void;
  onTriggerInstall: () => void;
  onImportState: (next: KalmaState) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  state,
  installPrompt,
  onClose,
  onSetThemePreference,
  onUpdateUserName,
  onUpdateReminders,
  onRequestStepSensor,
  onTriggerInstall,
  onImportState,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importMessage, setImportMessage] = useState('');
  const [nativePerms, setNativePerms] = useState<NativePermissionStatus | null>(
    null
  );

  const isNative = kalmaNative.isNative();

  const refreshPerms = async () => {
    const status = await kalmaNative.getPermissionStatus();
    setNativePerms(status);
  };

  useEffect(() => {
    if (!isNative) return;
    void refreshPerms();
    const onFocus = () => void refreshPerms();
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [isNative]);

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kalma-respaldo-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as KalmaState;
        if (
          parsed &&
          Array.isArray(parsed.goals) &&
          Array.isArray(parsed.routines)
        ) {
          onImportState(parsed);
          setImportMessage('Respaldo restaurado correctamente.');
        } else {
          setImportMessage('El archivo no tiene un formato válido de Kalma.');
        }
      } catch {
        setImportMessage('No se pudo leer el archivo seleccionado.');
      }
    };
    reader.readAsText(file);
  };

  const handleToggleReminders = async () => {
    const nextEnabled = !state.reminders.enabled;
    if (nextEnabled && isNative) {
      await kalmaNative.requestNotificationPermission();
      void refreshPerms();
    }
    const next = { ...state.reminders, enabled: nextEnabled };
    onUpdateReminders(next);
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={onClose}
    >
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <h3
              id="settings-modal-title"
              className="section-title"
              style={{ fontSize: '1.08rem' }}
            >
              Centro Kalma 2.0
            </h3>
            <span style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
              {isNative
                ? 'App Nativa Android (Galaxy S25 Ultra)'
                : 'Versión Web / PWA'}
            </span>
          </div>
          <button
            id="btn-close-settings"
            type="button"
            onClick={onClose}
            className="btn-soft"
            style={{ padding: '6px 11px' }}
          >
            Cerrar
          </button>
        </div>

        {/* 1. Perfil / Saludo personal */}
        <div className="form-field">
          <label
            className="form-label"
            htmlFor="input-user-name"
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <User size={13} />
            Tu nombre (para el saludo diario)
          </label>
          <input
            id="input-user-name"
            type="text"
            className="form-input"
            placeholder="Ej: Gonza"
            value={state.userName}
            onChange={(e) => onUpdateUserName(e.target.value)}
          />
        </div>

        {/* 2. Selector de Tema: Nórdico / Negro Foco AMOLED / Auto 20:00 */}
        <div className="sand-banner" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ fontSize: '0.86rem', fontWeight: 600 }}>
            Apariencia y descanso visual
          </div>
          <div className="segmented-bar">
            <button
              id="btn-theme-nordic"
              type="button"
              onClick={() => onSetThemePreference('nordic')}
              className={`segment-btn ${
                state.theme === 'nordic' ? 'active' : ''
              }`}
            >
              <Sun size={13} />
              Nórdico
            </button>
            <button
              id="btn-theme-night"
              type="button"
              onClick={() => onSetThemePreference('night')}
              className={`segment-btn ${
                state.theme === 'night' ? 'active' : ''
              }`}
            >
              <Moon size={13} />
              Negro Foco
            </button>
            <button
              id="btn-theme-auto"
              type="button"
              onClick={() => onSetThemePreference('auto')}
              className={`segment-btn ${
                state.theme === 'auto' ? 'active' : ''
              }`}
            >
              Auto 20h
            </button>
          </div>
          <div style={{ fontSize: '0.73rem', color: 'var(--ink-secondary)' }}>
            {state.theme === 'auto'
              ? 'Cambia automáticamente a Negro Foco AMOLED de 20:00 a 07:00.'
              : state.theme === 'night'
              ? 'Negros profundos mate (#08090B / #000000) optimizados para AMOLED.'
              : 'Blanco hueso, azul pizarra suave y arena sin sobreestimulación.'}
          </div>
        </div>

        {/* 3. Centro de Permisos Nativos Android (visible y funcional en APK) */}
        {isNative && (
          <div
            style={{
              padding: '14px',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-defined)',
              backgroundColor: 'var(--bg-page)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
              <Shield size={16} color="var(--slate)" />
              <strong style={{ fontSize: '0.88rem' }}>
                Permisos nativos del teléfono
              </strong>
            </div>

            {/* Permiso Podómetro Hardware 24/7 */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
              }}
            >
              <div style={{ fontSize: '0.79rem' }}>
                <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <Footprints size={13} /> Podómetro 24/7 (Hardware)
                </div>
                <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                  Cuenta pasos incluso con la app cerrada
                </div>
              </div>
              {nativePerms?.activityRecognition ? (
                <span className="quiet-badge lichen">
                  <Check size={12} /> Activo
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onRequestStepSensor();
                    setTimeout(() => void refreshPerms(), 1200);
                  }}
                  className="btn-slate-tint"
                  style={{ padding: '6px 10px', fontSize: '0.75rem' }}
                >
                  Activar
                </button>
              )}
            </div>

            {/* Permiso Bloqueador Real de Apps (Accesibilidad Android) */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                paddingTop: '8px',
                borderTop: '1px solid var(--border-hairline)',
              }}
            >
              <div style={{ fontSize: '0.79rem' }}>
                <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <Lock size={13} /> Bloqueador real de IG / TikTok
                </div>
                <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                  Habilitá “Kalma Escudo” en Accesibilidad
                </div>
              </div>
              {nativePerms?.accessibilityBlocker ? (
                <span className="quiet-badge lichen">
                  <Check size={12} /> Blindado
                </span>
              ) : (
                <button
                  id="btn-open-native-accessibility"
                  type="button"
                  onClick={() => void kalmaNative.openAccessibilitySettings()}
                  className="btn-primary"
                  style={{ padding: '6px 10px', fontSize: '0.75rem' }}
                >
                  Habilitar
                </button>
              )}
            </div>
          </div>
        )}

        {/* 4. Recordatorios Serenos de Rutina */}
        <div
          style={{
            padding: '14px',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-hairline)',
            backgroundColor: 'var(--bg-page)',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
              <Bell size={15} color="var(--slate)" />
              <strong style={{ fontSize: '0.86rem' }}>
                Recordatorios serenos de rutina
              </strong>
            </div>
            <button
              id="btn-toggle-reminders"
              type="button"
              onClick={handleToggleReminders}
              className={state.reminders.enabled ? 'btn-slate-tint' : 'btn-soft'}
              style={{ padding: '5px 11px', fontSize: '0.75rem' }}
            >
              {state.reminders.enabled ? 'Activos' : 'Activar'}
            </button>
          </div>

          {state.reminders.enabled && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr 1fr',
                gap: '8px',
              }}
            >
              <div className="form-field">
                <label className="form-label" htmlFor="rem-morning">
                  Mañana
                </label>
                <input
                  id="rem-morning"
                  type="time"
                  className="form-input"
                  style={{ padding: '7px 8px', fontSize: '0.8rem' }}
                  value={state.reminders.morningTime}
                  onChange={(e) =>
                    onUpdateReminders({
                      ...state.reminders,
                      morningTime: e.target.value,
                    })
                  }
                />
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="rem-afternoon">
                  Tarde
                </label>
                <input
                  id="rem-afternoon"
                  type="time"
                  className="form-input"
                  style={{ padding: '7px 8px', fontSize: '0.8rem' }}
                  value={state.reminders.afternoonTime}
                  onChange={(e) =>
                    onUpdateReminders({
                      ...state.reminders,
                      afternoonTime: e.target.value,
                    })
                  }
                />
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="rem-night">
                  Cierre noche
                </label>
                <input
                  id="rem-night"
                  type="time"
                  className="form-input"
                  style={{ padding: '7px 8px', fontSize: '0.8rem' }}
                  value={state.reminders.nightTime}
                  onChange={(e) =>
                    onUpdateReminders({
                      ...state.reminders,
                      nightTime: e.target.value,
                    })
                  }
                />
              </div>
            </div>
          )}
        </div>

        {/* 5. Instalación PWA (solo si está en navegador web) */}
        {!isNative && (
          <div
            style={{
              padding: '12px 14px',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-hairline)',
              backgroundColor: 'var(--bg-page)',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
              <Smartphone size={16} color="var(--slate)" />
              <strong style={{ fontSize: '0.86rem' }}>Instalar en celular</strong>
            </div>
            {installPrompt ? (
              <button
                id="btn-install-pwa-direct"
                type="button"
                onClick={onTriggerInstall}
                className="btn-primary"
              >
                Instalar ahora en pantalla de inicio
              </button>
            ) : (
              <div style={{ fontSize: '0.76rem', color: 'var(--ink-secondary)', lineHeight: 1.45 }}>
                Usá la APK nativa en Android para desbloquear el podómetro 24/7 y el bloqueador real de Instagram/TikTok, o instalá esta PWA desde el menú <strong>⋮</strong> de Chrome.
              </div>
            )}
          </div>
        )}

        {/* 6. Respaldo Local Privado */}
        <div
          style={{
            padding: '14px',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-hairline)',
            backgroundColor: 'var(--bg-page)',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div>
            <strong style={{ fontSize: '0.86rem', display: 'block' }}>
              Copia de seguridad local (100% privada)
            </strong>
            <span style={{ fontSize: '0.75rem', color: 'var(--ink-secondary)' }}>
              Exportá tus datos de la PWA e importalos dentro de tu APK nativa sin perder ni un día.
            </span>
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              id="btn-export-backup"
              type="button"
              onClick={handleExport}
              className="btn-soft"
              style={{ flex: 1 }}
            >
              <Download size={15} />
              Exportar
            </button>
            <button
              id="btn-import-backup"
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="btn-soft"
              style={{ flex: 1 }}
            >
              <Upload size={15} />
              Restaurar
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              style={{ display: 'none' }}
              onChange={handleFileChange}
            />
          </div>

          {importMessage && (
            <div
              style={{
                fontSize: '0.78rem',
                color: 'var(--lichen)',
                fontWeight: 600,
              }}
            >
              {importMessage}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
