import React, { useRef, useState } from 'react';
import { Download, Moon, Smartphone, Sun, Upload } from 'lucide-react';
import type { KalmaState } from '../types';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface SettingsModalProps {
  state: KalmaState;
  installPrompt: BeforeInstallPromptEvent | null;
  onClose: () => void;
  onToggleTheme: () => void;
  onTriggerInstall: () => void;
  onImportState: (next: KalmaState) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  state,
  installPrompt,
  onClose,
  onToggleTheme,
  onTriggerInstall,
  onImportState,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importMessage, setImportMessage] = useState('');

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
        if (parsed && Array.isArray(parsed.goals) && Array.isArray(parsed.routines)) {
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
          <h3 id="settings-modal-title" className="section-title" style={{ fontSize: '1.08rem' }}>
            Ajustes e instalación móvil
          </h3>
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

        {/* Apariencia Nórdica / Noche Cálida */}
        <div className="sand-banner">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
            }}
          >
            <div>
              <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>
                Descanso visual
              </div>
              <div style={{ fontSize: '0.77rem', color: 'var(--ink-secondary)' }}>
                {state.theme === 'nordic'
                  ? 'Paleta Nórdica (blanco hueso, azul pizarra y arena)'
                  : 'Negro Foco AMOLED (negros profundos mate sin distracciones)'}
              </div>
            </div>
            <button
              id="btn-switch-theme"
              type="button"
              onClick={onToggleTheme}
              className="btn-primary"
              style={{ flexShrink: 0, padding: '8px 13px' }}
            >
              {state.theme === 'nordic' ? <Moon size={15} /> : <Sun size={15} />}
              {state.theme === 'nordic' ? 'Negro Foco' : 'Modo claro'}
            </button>
          </div>
        </div>

        {/* Guía de Instalación como App Nativa PWA */}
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Smartphone size={17} color="var(--slate)" />
            <strong style={{ fontSize: '0.9rem' }}>
              Instalar Kalma en tu celular (funciona sin internet)
            </strong>
          </div>

          {installPrompt ? (
            <button
              id="btn-install-pwa-direct"
              type="button"
              onClick={onTriggerInstall}
              className="btn-primary"
            >
              Instalar ahora en mi pantalla de inicio
            </button>
          ) : (
            <div
              style={{
                fontSize: '0.8rem',
                color: 'var(--ink-secondary)',
                lineHeight: 1.5,
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
              }}
            >
              <div>
                <strong>En Android (Chrome):</strong> tocá el menú <strong>⋮</strong> arriba a la derecha y elegí <em>“Instalar aplicación”</em> o <em>“Agregar a la pantalla principal”</em>.
              </div>
              <div>
                <strong>En iPhone (Safari):</strong> tocá el botón <strong>Compartir</strong> abajo y seleccioná <em>“Agregar a inicio”</em>. Se abrirá a pantalla completa sin barras del navegador.
              </div>
            </div>
          )}
        </div>

        {/* Respaldo Local Privado */}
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
            <strong style={{ fontSize: '0.88rem', display: 'block' }}>
              Tus datos son 100% privados
            </strong>
            <span style={{ fontSize: '0.77rem', color: 'var(--ink-secondary)' }}>
              Todo se guarda en tu dispositivo sin cuentas ni rastreo. Podés guardar una copia de seguridad cuando quieras.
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
              Exportar copia
            </button>
            <button
              id="btn-import-backup"
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="btn-soft"
              style={{ flex: 1 }}
            >
              <Upload size={15} />
              Restaurar copia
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
            <div style={{ fontSize: '0.78rem', color: 'var(--lichen)', fontWeight: 600 }}>
              {importMessage}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
