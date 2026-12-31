import { Moon, Sun, Monitor, Volume2, VolumeX, Smartphone, Eye, Trash2, Home, RefreshCw, AlertTriangle, ArrowUpDown } from 'lucide-react';
import { Modal } from './Modal';
import type { AppPreferences, ThemeMode } from '../types';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  prefs: AppPreferences;
  onUpdatePrefs: (patch: Partial<AppPreferences>) => void;
  wakeLockSupported: boolean;
  wakeLockActive: boolean;
  hasActiveGame: boolean;
  onReturnToSetup?: () => void;
  onRequestReorder?: () => void;
  onRequestRestart?: () => void;
  onRequestEndGame?: () => void;
  onRequestEnableAdultMode?: () => void;
}

const THEME_OPTIONS: Array<{ value: ThemeMode; label: string; icon: typeof Sun }> = [
  { value: 'dark', label: 'Felt Dark', icon: Moon },
  { value: 'light', label: 'Card Light', icon: Sun },
  { value: 'system', label: 'System', icon: Monitor },
];

export function SettingsModal({
  open,
  onClose,
  prefs,
  onUpdatePrefs,
  wakeLockSupported,
  wakeLockActive,
  hasActiveGame,
  onReturnToSetup,
  onRequestReorder,
  onRequestRestart,
  onRequestEndGame,
  onRequestEnableAdultMode,
}: SettingsModalProps) {
  const handleToggleAdultMode = () => {
    if (prefs.adultMode) {
      onUpdatePrefs({ adultMode: false });
    } else if (onRequestEnableAdultMode) {
      onClose();
      onRequestEnableAdultMode();
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Settings">
      <div className="space-y-5 text-sm">
        {/* Theme */}
        <section>
          <h3
            className="mb-2 text-xs font-semibold uppercase tracking-wider"
            style={{ color: 'var(--accent-gold)' }}
          >
            Appearance
          </h3>
          <div className="grid grid-cols-3 gap-2">
            {THEME_OPTIONS.map(({ value, label, icon: Icon }) => {
              const selected = prefs.theme === value;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => onUpdatePrefs({ theme: value })}
                  aria-pressed={selected}
                  className="touch-btn flex flex-col items-center justify-center gap-1.5 rounded-xl border px-2 py-3 text-xs font-semibold transition active:scale-95"
                  style={{
                    borderColor: selected ? 'var(--accent-gold)' : 'var(--border)',
                    backgroundColor: selected
                      ? 'var(--accent-gold-bg)'
                      : 'var(--surface-elevated)',
                    color: selected ? 'var(--accent-gold)' : 'var(--text-secondary)',
                  }}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Toggles */}
        <section className="space-y-2">
          <h3
            className="mb-2 text-xs font-semibold uppercase tracking-wider"
            style={{ color: 'var(--accent-gold)' }}
          >
            Tabletop Feel
          </h3>

          <button
            type="button"
            onClick={() => onUpdatePrefs({ soundEnabled: !prefs.soundEnabled })}
            aria-pressed={prefs.soundEnabled}
            className="touch-btn flex w-full items-center justify-between rounded-xl border px-3.5 py-3 text-left transition active:scale-[0.99]"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-elevated)' }}
          >
            <span className="flex items-center gap-3">
              {prefs.soundEnabled ? (
                <Volume2 className="h-4 w-4" style={{ color: 'var(--accent-gold)' }} />
              ) : (
                <VolumeX className="h-4 w-4" style={{ color: 'var(--text-muted)' }} />
              )}
              <span>
                <span className="block font-medium">Sound effects</span>
                <span className="block text-xs" style={{ color: 'var(--text-muted)' }}>
                  Subtle tabletop clicks, bank chime &amp; farkle cue
                </span>
              </span>
            </span>
            <TogglePill active={prefs.soundEnabled} />
          </button>

          <button
            type="button"
            onClick={() => onUpdatePrefs({ hapticsEnabled: !prefs.hapticsEnabled })}
            aria-pressed={prefs.hapticsEnabled}
            className="touch-btn flex w-full items-center justify-between rounded-xl border px-3.5 py-3 text-left transition active:scale-[0.99]"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-elevated)' }}
          >
            <span className="flex items-center gap-3">
              <Smartphone
                className="h-4 w-4"
                style={{ color: prefs.hapticsEnabled ? 'var(--accent-gold)' : 'var(--text-muted)' }}
              />
              <span>
                <span className="block font-medium">Haptic feedback</span>
                <span className="block text-xs" style={{ color: 'var(--text-muted)' }}>
                  Light vibration on supported Android devices
                </span>
              </span>
            </span>
            <TogglePill active={prefs.hapticsEnabled} />
          </button>

          <button
            type="button"
            onClick={() => onUpdatePrefs({ wakeLockEnabled: !prefs.wakeLockEnabled })}
            aria-pressed={prefs.wakeLockEnabled}
            disabled={!wakeLockSupported}
            className="touch-btn flex w-full items-center justify-between rounded-xl border px-3.5 py-3 text-left transition active:scale-[0.99] disabled:opacity-50"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-elevated)' }}
          >
            <span className="flex items-center gap-3">
              <Eye
                className="h-4 w-4"
                style={{
                  color:
                    prefs.wakeLockEnabled && wakeLockSupported
                      ? 'var(--accent-gold)'
                      : 'var(--text-muted)',
                }}
              />
              <span>
                <span className="block font-medium">Keep screen awake</span>
                <span className="block text-xs" style={{ color: 'var(--text-muted)' }}>
                  {!wakeLockSupported
                    ? 'Not supported in this browser'
                    : wakeLockActive
                      ? 'Active — screen will stay on'
                      : 'Keeps phone awake during play'}
                </span>
              </span>
            </span>
            <TogglePill active={prefs.wakeLockEnabled && wakeLockSupported} />
          </button>

          <button
            type="button"
            onClick={handleToggleAdultMode}
            aria-pressed={prefs.adultMode}
            className="touch-btn flex w-full items-center justify-between rounded-xl border px-3.5 py-3 text-left transition active:scale-[0.99]"
            style={{
              borderColor: prefs.adultMode ? 'var(--farkle)' : 'var(--border)',
              backgroundColor: prefs.adultMode ? 'var(--farkle-bg)' : 'var(--surface-elevated)',
            }}
          >
            <span className="flex items-center gap-3">
              <AlertTriangle
                className="h-4 w-4"
                style={{ color: prefs.adultMode ? 'var(--farkle)' : 'var(--text-muted)' }}
              />
              <span>
                <span className="block font-medium">Enable Adult Mode</span>
                <span className="block text-xs" style={{ color: 'var(--text-muted)' }}>
                  {prefs.adultMode
                    ? 'Custom voice clips enabled'
                    : 'Use alternate voice sound effects'}
                </span>
              </span>
            </span>
            <TogglePill active={prefs.adultMode} />
          </button>
        </section>

        {/* Active game actions */}
        {hasActiveGame && (
          <section className="space-y-2 border-t pt-4" style={{ borderColor: 'var(--border)' }}>
            <h3
              className="mb-2 text-xs font-semibold uppercase tracking-wider"
              style={{ color: 'var(--accent-gold)' }}
            >
              Current Game
            </h3>
            {onReturnToSetup && (
              <button
                type="button"
                onClick={() => {
                  onReturnToSetup();
                  onClose();
                }}
                className="touch-btn flex w-full items-center gap-2.5 rounded-xl border px-3.5 py-3 font-medium transition active:scale-[0.99]"
                style={{
                  borderColor: 'var(--border)',
                  backgroundColor: 'var(--surface-elevated)',
                }}
              >
                <Home className="h-4 w-4" style={{ color: 'var(--accent-gold)' }} />
                New Game Setup / Stats
              </button>
            )}
            {onRequestReorder && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRequestReorder();
                }}
                className="touch-btn flex w-full items-center gap-2.5 rounded-xl border px-3.5 py-3 font-medium transition active:scale-[0.99]"
                style={{
                  borderColor: 'var(--border)',
                  backgroundColor: 'var(--surface-elevated)',
                }}
              >
                <ArrowUpDown className="h-4 w-4" style={{ color: 'var(--accent-gold)' }} />
                Reorder Players (Seating Order)
              </button>
            )}
            {onRequestRestart && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRequestRestart();
                }}
                className="touch-btn flex w-full items-center gap-2.5 rounded-xl border px-3.5 py-3 font-medium transition active:scale-[0.99]"
                style={{
                  borderColor: 'var(--border)',
                  backgroundColor: 'var(--surface-elevated)',
                }}
              >
                <RefreshCw className="h-4 w-4" style={{ color: 'var(--accent-gold)' }} />
                Restart Game (Same Players)
              </button>
            )}
            {onRequestEndGame && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRequestEndGame();
                }}
                className="touch-btn flex w-full items-center gap-2.5 rounded-xl border px-3.5 py-3 font-medium transition active:scale-[0.99]"
                style={{
                  borderColor: 'rgba(228, 93, 77, 0.35)',
                  backgroundColor: 'var(--farkle-bg)',
                  color: 'var(--farkle)',
                }}
              >
                <Trash2 className="h-4 w-4" />
                End Game &amp; Quit to Menu
              </button>
            )}
          </section>
        )}

        <p className="text-center text-xs" style={{ color: 'var(--text-muted)' }}>
          Farkle Scorekeeper · farkle.mikealbano.com
          <br />
          Works offline &amp; saves automatically on this device.
        </p>
      </div>
    </Modal>
  );
}

function TogglePill({ active }: { active: boolean }) {
  return (
    <span
      className="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors"
      style={{
        borderColor: active ? 'var(--accent-gold)' : 'var(--border-strong)',
        backgroundColor: active ? 'var(--accent-gold)' : 'var(--surface-muted)',
      }}
      aria-hidden="true"
    >
      <span
        className="inline-block h-4 w-4 rounded-full transition-transform"
        style={{
          transform: active ? 'translateX(22px)' : 'translateX(3px)',
          backgroundColor: active ? 'var(--accent-gold-ink)' : 'var(--text-muted)',
        }}
      />
    </span>
  );
}
