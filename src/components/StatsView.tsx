import { useState } from 'react';
import { ArrowLeft, Crown, Trash2, Trophy, History } from 'lucide-react';
import type { CompletedGame } from '../types';
import { computeLifetimeStats } from '../storage';
import { formatScore } from '../rules';

interface StatsViewProps {
  history: CompletedGame[];
  onBack: () => void;
  onClearHistory: () => void;
}

export function StatsView({ history, onBack, onClearHistory }: StatsViewProps) {
  const [tab, setTab] = useState<'leaderboard' | 'games'>('leaderboard');
  const stats = computeLifetimeStats(history);

  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-lg flex-col px-safe pt-safe pb-safe">
      <header className="flex items-center justify-between gap-2 pb-4">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="touch-btn flex h-10 w-10 items-center justify-center rounded-xl border transition active:scale-95"
            style={{
              borderColor: 'var(--border)',
              backgroundColor: 'var(--surface)',
              color: 'var(--text-primary)',
            }}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <div>
            <h1 className="font-display text-xl font-bold leading-none">Stats &amp; History</h1>
            <p className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
              {history.length} completed {history.length === 1 ? 'game' : 'games'}
            </p>
          </div>
        </div>
        {history.length > 0 && (
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Clear all saved game history and lifetime stats?')) {
                onClearHistory();
              }
            }}
            aria-label="Clear history"
            className="touch-btn flex h-10 w-10 items-center justify-center rounded-xl border transition active:scale-95"
            style={{
              borderColor: 'var(--border)',
              backgroundColor: 'var(--surface)',
              color: 'var(--farkle)',
            }}
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </header>

      {/* Tabs */}
      <div
        className="mb-4 grid grid-cols-2 gap-1 rounded-xl border p-1"
        style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
      >
        <button
          type="button"
          onClick={() => setTab('leaderboard')}
          className="touch-btn flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition"
          style={{
            backgroundColor: tab === 'leaderboard' ? 'var(--accent-gold-bg)' : 'transparent',
            color: tab === 'leaderboard' ? 'var(--accent-gold)' : 'var(--text-secondary)',
          }}
        >
          <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
          Leaderboard
        </button>
        <button
          type="button"
          onClick={() => setTab('games')}
          className="touch-btn flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition"
          style={{
            backgroundColor: tab === 'games' ? 'var(--accent-gold-bg)' : 'transparent',
            color: tab === 'games' ? 'var(--accent-gold)' : 'var(--text-secondary)',
          }}
        >
          <History className="h-3.5 w-3.5" aria-hidden="true" />
          Past Games
        </button>
      </div>

      <main className="flex-1 space-y-3 pb-8">
        {history.length === 0 ? (
          <div className="surface-card rounded-2xl p-8 text-center">
            <Trophy
              className="mx-auto mb-3 h-8 w-8 opacity-60"
              style={{ color: 'var(--accent-gold)' }}
              aria-hidden="true"
            />
            <p className="font-display text-lg font-semibold">No completed games yet</p>
            <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
              Finish a game to track wins, high scores, best turns, and Farkle rates.
            </p>
          </div>
        ) : tab === 'leaderboard' ? (
          stats.map((p, idx) => {
            const winPct = Math.round((p.wins / p.gamesPlayed) * 100);
            const avgBank =
              p.bankedTurns > 0 ? Math.round(p.totalScore / p.bankedTurns) : 0;
            const farkleRate =
              p.totalTurns > 0 ? Math.round((p.totalFarkles / p.totalTurns) * 100) : 0;
            return (
              <div key={p.name} className="surface-card rounded-2xl p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold"
                      style={{
                        backgroundColor:
                          idx === 0 ? 'var(--accent-gold)' : 'var(--surface-muted)',
                        color:
                          idx === 0 ? 'var(--accent-gold-ink)' : 'var(--text-secondary)',
                      }}
                    >
                      {idx === 0 ? <Crown className="h-3.5 w-3.5" aria-hidden="true" /> : idx + 1}
                    </span>
                    <div>
                      <h2 className="font-display text-base font-bold leading-tight">{p.name}</h2>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {p.wins} {p.wins === 1 ? 'win' : 'wins'} / {p.gamesPlayed} games ({winPct}%)
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p
                      className="tabular-nums text-lg font-bold leading-none"
                      style={{ color: 'var(--accent-gold)' }}
                    >
                      {formatScore(p.highGame)}
                    </p>
                    <p className="mt-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      Best game
                    </p>
                  </div>
                </div>

                <div
                  className="mt-3 grid grid-cols-3 gap-2 border-t pt-3 text-center text-xs"
                  style={{ borderColor: 'var(--border)' }}
                >
                  <div>
                    <p className="tabular-nums font-semibold">{formatScore(p.highTurn)}</p>
                    <p style={{ color: 'var(--text-muted)' }}>Best turn</p>
                  </div>
                  <div>
                    <p className="tabular-nums font-semibold">{formatScore(avgBank)}</p>
                    <p style={{ color: 'var(--text-muted)' }}>Avg bank</p>
                  </div>
                  <div>
                    <p className="tabular-nums font-semibold">{farkleRate}%</p>
                    <p style={{ color: 'var(--text-muted)' }}>Farkle rate</p>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          history.map((game) => {
            const sortedPlayers = [...game.players].sort((a, b) => b.score - a.score);
            const date = new Date(game.completedAt).toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            });
            return (
              <div key={game.id} className="surface-card rounded-2xl p-4">
                <div className="mb-2.5 flex items-center justify-between text-xs" style={{ color: 'var(--text-muted)' }}>
                  <span>{date}</span>
                  <span>
                    {game.rounds} rounds · Target {formatScore(game.settings.targetScore)}
                  </span>
                </div>
                <ul className="space-y-1.5">
                  {sortedPlayers.map((p) => (
                    <li
                      key={p.id}
                      className="flex items-center justify-between gap-2 text-sm"
                    >
                      <span className="flex items-center gap-1.5 font-medium">
                        {p.isWinner && (
                          <Crown
                            className="h-3.5 w-3.5"
                            style={{ color: 'var(--accent-gold)' }}
                            aria-hidden="true"
                          />
                        )}
                        {p.name}
                      </span>
                      <span
                        className="tabular-nums font-bold"
                        style={{
                          color: p.isWinner ? 'var(--accent-gold)' : 'var(--text-primary)',
                        }}
                      >
                        {formatScore(p.score)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })
        )}
      </main>
    </div>
  );
}
