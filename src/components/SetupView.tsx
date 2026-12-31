import { useState, type FormEvent } from 'react';
import {
  Plus,
  X,
  ArrowUp,
  ArrowDown,
  Play,
  BookOpen,
  Settings,
  Trophy,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  Shuffle,
} from 'lucide-react';
import type { ActiveGame, GameSettings } from '../types';
import { formatScore } from '../rules';
import { DieFace } from './DieFace';

interface SetupViewProps {
  activeGame: ActiveGame | null;
  onResumeGame: () => void;
  onStartGame: (playerNames: string[], settings: GameSettings) => void;
  defaultSettings: GameSettings;
  roster: string[];
  onOpenRules: () => void;
  onOpenSettings: () => void;
  onOpenStats: () => void;
  historyCount: number;
  adultMode: boolean;
  onToggleAdultMode: (next: boolean) => void;
}

export function SetupView({
  activeGame,
  onResumeGame,
  onStartGame,
  defaultSettings,
  roster,
  onOpenRules,
  onOpenSettings,
  onOpenStats,
  historyCount,
  adultMode,
  onToggleAdultMode,
}: SetupViewProps) {
  const [players, setPlayers] = useState<string[]>(() => {
    if (activeGame && !activeGame.isComplete && activeGame.players.length >= 2) {
      return activeGame.players.map((p) => p.name);
    }
    return [];
  });
  const [newName, setNewName] = useState('');
  const [settings, setSettings] = useState<GameSettings>(() => ({
    ...(activeGame?.settings ?? defaultSettings),
  }));
  const [showHouseRules, setShowHouseRules] = useState(false);

  const canStart = players.length >= 2 && players.every((n) => n.trim().length > 0);

  const addPlayer = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    if (players.some((p) => p.toLowerCase() === trimmed.toLowerCase())) {
      setNewName('');
      return;
    }
    setPlayers((prev) => [...prev, trimmed]);
    setNewName('');
  };

  const handleSubmitName = (e: FormEvent) => {
    e.preventDefault();
    addPlayer(newName);
  };

  const removePlayer = (index: number) => {
    setPlayers((prev) => prev.filter((_, i) => i !== index));
  };

  const movePlayer = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= players.length) return;
    setPlayers((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const shufflePlayers = () => {
    setPlayers((prev) => {
      const next = [...prev];
      for (let i = next.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [next[i], next[j]] = [next[j], next[i]];
      }
      return next;
    });
  };

  const quickSuggestions = roster.filter(
    (name) => !players.some((p) => p.toLowerCase() === name.toLowerCase())
  );

  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-lg flex-col px-safe pt-safe pb-safe">
      {/* Header */}
      <header className="flex items-center justify-between gap-2 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex -space-x-2">
            <DieFace value={5} size={28} className="-rotate-12 shadow-sm" />
            <DieFace value={1} size={28} className="rotate-6 shadow-sm" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold leading-none tracking-tight">
              Farkle
            </h1>
            <p className="mt-0.5 text-[11px] font-medium uppercase tracking-widest" style={{ color: 'var(--accent-gold)' }}>
              Scorekeeper
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenStats}
            aria-label="Stats and history"
            className="touch-btn relative flex h-10 w-10 items-center justify-center rounded-xl border transition active:scale-95"
            style={{
              borderColor: 'var(--border)',
              backgroundColor: 'var(--surface)',
              color: 'var(--text-secondary)',
            }}
          >
            <Trophy className="h-4 w-4" aria-hidden="true" />
            {historyCount > 0 && (
              <span
                className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold"
                style={{ backgroundColor: 'var(--accent-gold)', color: 'var(--accent-gold-ink)' }}
              >
                {historyCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={onOpenRules}
            aria-label="Rules reference"
            className="touch-btn flex h-10 w-10 items-center justify-center rounded-xl border transition active:scale-95"
            style={{
              borderColor: 'var(--border)',
              backgroundColor: 'var(--surface)',
              color: 'var(--text-secondary)',
            }}
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Settings"
            className="touch-btn flex h-10 w-10 items-center justify-center rounded-xl border transition active:scale-95"
            style={{
              borderColor: 'var(--border)',
              backgroundColor: 'var(--surface)',
              color: 'var(--text-secondary)',
            }}
          >
            <Settings className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      <main className="flex-1 space-y-4 pb-6">
        {/* Resume banner */}
        {activeGame && !activeGame.isComplete && (
          <button
            type="button"
            onClick={onResumeGame}
            className="surface-elevated animate-pop-in flex w-full items-center justify-between gap-3 rounded-2xl p-4 text-left transition active:scale-[0.99]"
            style={{ borderColor: 'var(--accent-gold)' }}
          >
            <div className="min-w-0">
              <p
                className="text-[11px] font-semibold uppercase tracking-wider"
                style={{ color: 'var(--accent-gold)' }}
              >
                Game in progress · Round {activeGame.round}
              </p>
              <p className="mt-0.5 truncate font-semibold">
                {activeGame.players.map((p) => `${p.name} (${formatScore(p.score)})`).join(' · ')}
              </p>
            </div>
            <span
              className="flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-bold"
              style={{
                backgroundColor: 'var(--accent-gold)',
                color: 'var(--accent-gold-ink)',
              }}
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              Resume
            </span>
          </button>
        )}

        {/* Players card */}
        <section className="surface-card rounded-2xl p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold">Players ({players.length})</h2>
            {players.length >= 2 && (
              <button
                type="button"
                onClick={shufflePlayers}
                className="flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition active:scale-95"
                style={{
                  borderColor: 'var(--border)',
                  backgroundColor: 'var(--surface-muted)',
                  color: 'var(--text-secondary)',
                }}
              >
                <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                Shuffle
              </button>
            )}
          </div>

          <form onSubmit={handleSubmitName} className="mb-3 flex gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Add player name..."
              maxLength={24}
              enterKeyHint="done"
              className="touch-btn min-w-0 flex-1 rounded-xl border px-3.5 py-2.5 text-base focus:outline-none"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--surface-muted)',
                color: 'var(--text-primary)',
              }}
              aria-label="New player name"
            />
            <button
              type="submit"
              disabled={!newName.trim()}
              className="touch-btn flex shrink-0 items-center justify-center gap-1 rounded-xl px-4 py-2.5 text-sm font-bold transition active:scale-95 disabled:opacity-40"
              style={{
                backgroundColor: 'var(--accent-gold)',
                color: 'var(--accent-gold-ink)',
              }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add
            </button>
          </form>

          {quickSuggestions.length > 0 && (
            <div className="mb-3">
              <p className="mb-1.5 text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                Recent players (tap to add)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {quickSuggestions.slice(0, 8).map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => addPlayer(name)}
                    className="rounded-full border px-3 py-1 text-xs font-medium transition active:scale-95"
                    style={{
                      borderColor: 'var(--border)',
                      backgroundColor: 'var(--surface-muted)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    + {name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {players.length === 0 ? (
            <p className="py-4 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              Add at least 2 players to start.
            </p>
          ) : (
            <ul className="space-y-2">
              {players.map((name, idx) => (
                <li
                  key={`${name}-${idx}`}
                  className="flex items-center gap-2 rounded-xl border px-3 py-2"
                  style={{
                    borderColor: 'var(--border)',
                    backgroundColor: 'var(--surface-elevated)',
                  }}
                >
                  <span
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums"
                    style={{
                      backgroundColor: 'var(--surface-muted)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    {idx + 1}
                  </span>
                  <input
                    type="text"
                    value={name}
                    maxLength={24}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPlayers((prev) => prev.map((p, i) => (i === idx ? val : p)));
                    }}
                    aria-label={`Player ${idx + 1} name`}
                    className="min-w-0 flex-1 bg-transparent text-base font-medium focus:outline-none"
                    style={{ color: 'var(--text-primary)' }}
                  />
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => movePlayer(idx, -1)}
                      disabled={idx === 0}
                      aria-label={`Move ${name} up`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border disabled:opacity-30"
                      style={{
                        borderColor: 'var(--border)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => movePlayer(idx, 1)}
                      disabled={idx === players.length - 1}
                      aria-label={`Move ${name} down`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border disabled:opacity-30"
                      style={{
                        borderColor: 'var(--border)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removePlayer(idx)}
                      aria-label={`Remove ${name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border"
                      style={{
                        borderColor: 'var(--border)',
                        color: 'var(--farkle)',
                      }}
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* House rules */}
        <section className="surface-card rounded-2xl overflow-hidden">
          <button
            type="button"
            onClick={() => setShowHouseRules((v) => !v)}
            aria-expanded={showHouseRules}
            className="touch-btn flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
          >
            <span className="flex items-center gap-2.5">
              <SlidersHorizontal
                className="h-4 w-4"
                style={{ color: 'var(--accent-gold)' }}
                aria-hidden="true"
              />
              <span>
                <span className="block font-display text-base font-semibold">House Rules</span>
                <span className="block text-xs" style={{ color: 'var(--text-muted)' }}>
                  {settings.openingScore > 0
                    ? `${formatScore(settings.openingScore)} to open`
                    : 'No opening min'}{' '}
                  · {formatScore(settings.targetScore)} to win · 3×1s = {formatScore(settings.threeOnesValue)}
                  {settings.threeFarklesPenalty
                    ? ` · 3 Farkles −${settings.threeFarklesPenaltyAmount}`
                    : ''}
                  {adultMode ? ' · Adult Mode' : ''}
                </span>
              </span>
            </span>
            {showHouseRules ? (
              <ChevronUp className="h-4 w-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
            ) : (
              <ChevronDown className="h-4 w-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
            )}
          </button>

          {showHouseRules && (
            <div
              className="space-y-4 border-t px-4 py-4 text-sm"
              style={{ borderColor: 'var(--border)' }}
            >
              {/* Target score */}
              <div>
                <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                  Winning Score
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {[5000, 10000, 15000].map((val) => {
                    const active = settings.targetScore === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setSettings((s) => ({ ...s, targetScore: val }))}
                        className="touch-btn rounded-xl border py-2 text-xs font-bold tabular-nums"
                        style={{
                          borderColor: active ? 'var(--accent-gold)' : 'var(--border)',
                          backgroundColor: active
                            ? 'var(--accent-gold-bg)'
                            : 'var(--surface-muted)',
                          color: active ? 'var(--accent-gold)' : 'var(--text-secondary)',
                        }}
                      >
                        {formatScore(val)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Opening score */}
              <div>
                <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                  Minimum to Get on the Board
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {[0, 300, 500, 1000].map((val) => {
                    const active = settings.openingScore === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setSettings((s) => ({ ...s, openingScore: val }))}
                        className="touch-btn rounded-xl border py-2 text-xs font-bold tabular-nums"
                        style={{
                          borderColor: active ? 'var(--accent-gold)' : 'var(--border)',
                          backgroundColor: active
                            ? 'var(--accent-gold-bg)'
                            : 'var(--surface-muted)',
                          color: active ? 'var(--accent-gold)' : 'var(--text-secondary)',
                        }}
                      >
                        {val === 0 ? 'None' : formatScore(val)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Three 1s variant */}
              <div>
                <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                  Three 1s Value
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {([300, 1000] as const).map((val) => {
                    const active = settings.threeOnesValue === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setSettings((s) => ({ ...s, threeOnesValue: val }))}
                        className="touch-btn rounded-xl border py-2 text-xs font-bold tabular-nums"
                        style={{
                          borderColor: active ? 'var(--accent-gold)' : 'var(--border)',
                          backgroundColor: active
                            ? 'var(--accent-gold-bg)'
                            : 'var(--surface-muted)',
                          color: active ? 'var(--accent-gold)' : 'var(--text-secondary)',
                        }}
                      >
                        {formatScore(val)} pts {val === 300 ? '(Your Card)' : '(Classic)'}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Toggles */}
              <div className="space-y-2">
                <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-3 py-2.5" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-elevated)' }}>
                  <span>
                    <span className="block font-medium">Final round</span>
                    <span className="block text-xs" style={{ color: 'var(--text-muted)' }}>
                      Everyone gets 1 last turn after someone reaches {formatScore(settings.targetScore)}
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.finalRoundEnabled}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, finalRoundEnabled: e.target.checked }))
                    }
                    className="h-5 w-5 accent-amber-500"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-3 py-2.5" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-elevated)' }}>
                  <span>
                    <span className="block font-medium">3 Farkles in a row penalty</span>
                    <span className="block text-xs" style={{ color: 'var(--text-muted)' }}>
                      Subtract {formatScore(settings.threeFarklesPenaltyAmount)} pts on 3 consecutive Farkles
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.threeFarklesPenalty}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, threeFarklesPenalty: e.target.checked }))
                    }
                    className="h-5 w-5 accent-amber-500"
                  />
                </label>

                <label
                  className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-3 py-2.5"
                  style={{
                    borderColor: adultMode ? 'var(--farkle)' : 'var(--border)',
                    backgroundColor: adultMode ? 'var(--farkle-bg)' : 'var(--surface-elevated)',
                  }}
                >
                  <span>
                    <span className="block font-medium">Enable Adult Mode</span>
                    <span className="block text-xs" style={{ color: 'var(--text-muted)' }}>
                      Use alternate voice sound effects
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={adultMode}
                    onChange={(e) => onToggleAdultMode(e.target.checked)}
                    className="h-5 w-5 accent-red-500"
                  />
                </label>
              </div>
            </div>
          )}
        </section>

        {/* Start Game CTA */}
        <button
          type="button"
          disabled={!canStart}
          onClick={() => onStartGame(players.map((p) => p.trim()), settings)}
          className="touch-btn flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-4 text-base font-bold shadow-lg transition active:scale-[0.98] disabled:opacity-40"
          style={{
            backgroundColor: 'var(--bank)',
            color: 'var(--bank-ink)',
          }}
        >
          <Play className="h-5 w-5 fill-current" aria-hidden="true" />
          Start New Game
        </button>

        {activeGame && !activeGame.isComplete && (
          <p className="text-center text-xs" style={{ color: 'var(--text-muted)' }}>
            Starting a new game replaces your in-progress game.
          </p>
        )}
      </main>
    </div>
  );
}
