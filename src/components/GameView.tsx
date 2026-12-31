import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import {
  BookOpen,
  History,
  Settings,
  RotateCcw,
  Crown,
  Plus,
  X,
  Eye,
  Trophy,
  AlertTriangle,
  Keyboard,
  RefreshCw,
  Home,
  CornerDownRight,
  ArrowUpDown,
} from 'lucide-react';
import type { ActiveGame, ScoringComboDef } from '../types';
import { formatScore, getScoringCombos } from '../rules';
import { DieFace } from './DieFace';
import { AnimatedScore } from './AnimatedScore';

const CONFETTI_COLORS = ['#e8be5a', '#f6f1e4', '#3fb97a', '#e45d4d', '#f9dfa0'];

interface TurnToast {
  id: number;
  label: string;
  sublabel?: string;
  tone: 'bank' | 'big' | 'farkle';
}

interface StampBanner {
  id: number;
  title: string;
  subtitle?: string;
  tone: 'gold' | 'red';
}

interface GameViewProps {
  game: ActiveGame;
  onAddCombo: (combo: ScoringComboDef) => void;
  onAddManualPoints: (points: number) => void;
  onBuildOnPrevious: () => void;
  onRemovePendingCombo: (id: string) => void;
  onClearPendingCombos: () => void;
  onBank: () => void;
  onFarkle: () => void;
  onUndoLastTurn: () => void;
  onOpenRules: () => void;
  onOpenHistory: () => void;
  onOpenSettings: () => void;
  onOpenReorder: () => void;
  onRematch: () => void;
  onNewGame: () => void;
  onRequestEndGame: () => void;
  onJumpToPlayer: (index: number) => void;
  wakeLockActive: boolean;
}

export function GameView({
  game,
  onAddCombo,
  onAddManualPoints,
  onBuildOnPrevious,
  onRemovePendingCombo,
  onClearPendingCombos,
  onBank,
  onFarkle,
  onUndoLastTurn,
  onOpenRules,
  onOpenHistory,
  onOpenSettings,
  onOpenReorder,
  onRematch,
  onNewGame,
  onRequestEndGame,
  onJumpToPlayer,
  wakeLockActive,
}: GameViewProps) {
  const [showManual, setShowManual] = useState(false);
  const [manualValue, setManualValue] = useState('');

  // Transient animation states (never shift layout)
  const [turnToast, setTurnToast] = useState<TurnToast | null>(null);
  const [stampBanner, setStampBanner] = useState<StampBanner | null>(null);
  const [vignetteKey, setVignetteKey] = useState(0);
  const [shakePlayer, setShakePlayer] = useState<{ id: string; key: number } | null>(null);
  const [crownHopKey, setCrownHopKey] = useState(0);
  const [dieTumbleKey, setDieTumbleKey] = useState(0);

  const prevTurnCountRef = useRef(game.turns.length);
  const prevFinalRoundRef = useRef(game.finalRoundTriggeredBy);
  const prevPlayerIdxRef = useRef(game.currentPlayerIndex);
  const prevLeaderIdRef = useRef<string | null>(null);

  const confettiPieces = useMemo(
    () =>
      Array.from({ length: 24 }).map((_, i) => ({
        left: `${4 + ((i * 39) % 92)}%`,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        delay: `${(i % 8) * 0.08}s`,
        dur: `${2.2 + (i % 5) * 0.35}s`,
        drift: `${((i % 7) - 3) * 18}px`,
        spin: `${i % 2 === 0 ? 540 : -540}deg`,
        isChip: i % 4 === 0,
      })),
    []
  );

  const combos = getScoringCombos(game.settings);
  const singles = combos.filter((c) => c.category === 'singles');
  const triplets = combos.filter((c) => c.category === 'triplets');
  const specials = combos.filter((c) => c.category === 'combos');

  const currentPlayer = game.players[game.currentPlayerIndex];
  const pendingPoints = game.pendingCombos.reduce((sum, c) => sum + c.points, 0);
  const pendingDice = game.pendingCombos.reduce((sum, c) => sum + c.diceCount, 0);
  const diceMod = pendingDice % 6;
  const isHotDice = pendingDice > 0 && diceMod === 0;
  const diceRemaining = pendingDice === 0 ? 6 : diceMod === 0 ? 6 : 6 - diceMod;

  const maxScore = Math.max(...game.players.map((p) => p.score));
  const leaders = maxScore > 0 ? game.players.filter((p) => p.score === maxScore) : [];
  const soleLeaderId = leaders.length === 1 ? leaders[0].id : null;

  // Trigger subtle die tumble when the active player advances
  useEffect(() => {
    if (prevPlayerIdxRef.current !== game.currentPlayerIndex) {
      prevPlayerIdxRef.current = game.currentPlayerIndex;
      setDieTumbleKey((k) => k + 1);
    }
  }, [game.currentPlayerIndex]);

  // Hop the crown when a new sole leader takes first place
  useEffect(() => {
    if (soleLeaderId && prevLeaderIdRef.current && prevLeaderIdRef.current !== soleLeaderId) {
      setCrownHopKey((k) => k + 1);
    }
    prevLeaderIdRef.current = soleLeaderId;
  }, [soleLeaderId]);

  // Trigger floating pop-ups & drama stamps strictly when a NEW turn is recorded
  useEffect(() => {
    if (game.turns.length > prevTurnCountRef.current) {
      const added = game.turns.slice(prevTurnCountRef.current);
      const last = added[added.length - 1];
      const penaltyTurn = added.find((t) => t.type === 'penalty');
      const key = Date.now();

      if (penaltyTurn) {
        setTurnToast({
          id: key,
          label: `${formatScore(penaltyTurn.points)}!`,
          sublabel: '3 Farkles in a row',
          tone: 'farkle',
        });
        setStampBanner({
          id: key,
          title: 'CURSED!',
          subtitle: `${penaltyTurn.playerName} ${formatScore(penaltyTurn.points)} pts`,
          tone: 'red',
        });
        setVignetteKey(key);
        setShakePlayer({ id: penaltyTurn.playerId, key });
      } else if (last?.type === 'farkle') {
        setTurnToast({
          id: key,
          label: 'FARKLE!',
          sublabel: last.playerName,
          tone: 'farkle',
        });
      } else if (last?.type === 'bank') {
        setTurnToast({
          id: key,
          label: `+${formatScore(last.points)}!`,
          sublabel: last.points >= 1000 ? `Huge turn, ${last.playerName}!` : last.playerName,
          tone: last.points >= 1000 ? 'big' : 'bank',
        });
      }
    }

    if (game.finalRoundTriggeredBy && !prevFinalRoundRef.current && !game.isComplete) {
      const triggerPlayer = game.players.find((p) => p.id === game.finalRoundTriggeredBy);
      setStampBanner({
        id: Date.now() + 1,
        title: 'FINAL ROUND!',
        subtitle: triggerPlayer
          ? `${triggerPlayer.name} reached ${formatScore(game.settings.targetScore)}`
          : undefined,
        tone: 'gold',
      });
    }

    prevTurnCountRef.current = game.turns.length;
    prevFinalRoundRef.current = game.finalRoundTriggeredBy;
  }, [
    game.finalRoundTriggeredBy,
    game.isComplete,
    game.players,
    game.settings.targetScore,
    game.turns,
  ]);

  // Auto-clear transient overlays
  useEffect(() => {
    if (!turnToast) return;
    const t = window.setTimeout(() => setTurnToast(null), 1200);
    return () => window.clearTimeout(t);
  }, [turnToast]);

  useEffect(() => {
    if (!stampBanner) return;
    const t = window.setTimeout(() => setStampBanner(null), 1550);
    return () => window.clearTimeout(t);
  }, [stampBanner]);

  useEffect(() => {
    if (!vignetteKey) return;
    const t = window.setTimeout(() => setVignetteKey(0), 950);
    return () => window.clearTimeout(t);
  }, [vignetteKey]);

  const needsToOpen =
    currentPlayer &&
    !currentPlayer.isOnBoard &&
    game.settings.openingScore > 0;
  const meetsOpening = !needsToOpen || pendingPoints >= game.settings.openingScore;
  const canBank = pendingPoints > 0 && meetsOpening;

  const isNextFarklePenalty =
    game.settings.threeFarklesPenalty &&
    currentPlayer &&
    currentPlayer.consecutiveFarkles >= 2;

  const isFinalRound = game.finalRoundTriggeredBy !== null && !game.isComplete;

  const previousTurn = [...game.turns]
    .reverse()
    .find((t) => t.type !== 'penalty');
  const canBuildOnPrevious =
    pendingPoints === 0 &&
    Boolean(
      previousTurn &&
        previousTurn.type === 'bank' &&
        previousTurn.points > 0 &&
        previousTurn.playerId !== currentPlayer?.id
    );

  const handleManualSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(manualValue, 10);
    if (!Number.isNaN(parsed) && parsed > 0) {
      onAddManualPoints(parsed);
      setManualValue('');
      setShowManual(false);
    }
  };

  const handleManualKeyQuick = (amount: number) => {
    const current = parseInt(manualValue, 10);
    const base = Number.isNaN(current) || current < 0 ? 0 : current;
    setManualValue(String(base + amount));
  };

  if (game.isComplete) {
    const sorted = [...game.players].sort((a, b) => b.score - a.score);
    const winners = sorted.filter((p) => game.winnerIds.includes(p.id));
    const winnerNames = winners.map((w) => w.name).join(' & ');

    // Compute end-of-game superlative awards
    const maxTurn = Math.max(0, ...game.players.map((p) => p.highestTurn));
    const highRollerId =
      maxTurn > 0 ? game.players.find((p) => p.highestTurn === maxTurn)?.id ?? null : null;

    const maxFarkles = Math.max(0, ...game.players.map((p) => p.totalFarkles));
    const riskTakerId =
      maxFarkles > 0 ? game.players.find((p) => p.totalFarkles === maxFarkles)?.id ?? null : null;

    const eligibleSteady = game.players.filter((p) => p.turnsPlayed >= 2 && p.bankedTurns > 0);
    let steadyHandId: string | null = null;
    if (eligibleSteady.length > 0) {
      const bestRate = Math.max(
        ...eligibleSteady.map((p) => p.bankedTurns / p.turnsPlayed)
      );
      const steadyCandidate = eligibleSteady.find(
        (p) => p.bankedTurns / p.turnsPlayed === bestRate
      );
      if (steadyCandidate && steadyCandidate.id !== riskTakerId) {
        steadyHandId = steadyCandidate.id;
      }
    }

    return (
      <div className="relative mx-auto flex min-h-[100dvh] w-full max-w-lg flex-col overflow-hidden px-safe pt-safe pb-safe">
        {/* Lightweight confetti / gold-chip burst */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
        >
          {confettiPieces.map((c, idx) => (
            <span
              key={idx}
              className="confetti-piece absolute top-0 block"
              style={
                {
                  left: c.left,
                  width: c.isChip ? '10px' : '8px',
                  height: c.isChip ? '10px' : '12px',
                  borderRadius: c.isChip ? '9999px' : '2px',
                  backgroundColor: c.color,
                  '--drift': c.drift,
                  '--spin': c.spin,
                  '--dur': c.dur,
                  '--delay': c.delay,
                } as CSSProperties
              }
            />
          ))}
        </div>
        <header className="flex items-center justify-between gap-2 pb-4">
          <div className="flex items-center gap-2">
            <DieFace value={1} size={26} />
            <span className="font-display text-xl font-bold">Game Over</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenHistory}
              aria-label="Turn history"
              className="touch-btn flex h-10 w-10 items-center justify-center rounded-xl border"
              style={{
                borderColor: 'var(--border)',
                backgroundColor: 'var(--surface)',
                color: 'var(--text-secondary)',
              }}
            >
              <History className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Settings"
              className="touch-btn flex h-10 w-10 items-center justify-center rounded-xl border"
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

        <main className="flex-1 space-y-4 pb-8">
          <div
            className="surface-elevated animate-pop-in rounded-3xl p-6 text-center"
            style={{ borderColor: 'var(--accent-gold)' }}
          >
            <div
              className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full"
              style={{ backgroundColor: 'var(--accent-gold-bg)', color: 'var(--accent-gold)' }}
            >
              <Trophy className="h-7 w-7" aria-hidden="true" />
            </div>
            <p
              className="text-xs font-bold uppercase tracking-widest"
              style={{ color: 'var(--accent-gold)' }}
            >
              {winners.length > 1 ? 'Tie Game!' : 'Winner!'}
            </p>
            <h1 className="font-display mt-1 text-3xl font-bold">{winnerNames}</h1>
            <p
              className="tabular-nums mt-1 text-2xl font-bold"
              style={{ color: 'var(--accent-gold)' }}
            >
              {formatScore(winners[0]?.score ?? 0)} pts
            </p>
            <p className="mt-2 text-xs" style={{ color: 'var(--text-muted)' }}>
              Finished in {game.round} {game.round === 1 ? 'round' : 'rounds'}
            </p>
          </div>

          <section className="surface-card rounded-2xl p-4">
            <h2 className="font-display mb-3 text-base font-semibold">Final Standings</h2>
            <ul className="space-y-2">
              {sorted.map((p, idx) => {
                const isWinner = game.winnerIds.includes(p.id);
                return (
                  <li
                    key={p.id}
                    className="flex items-center justify-between gap-3 rounded-xl border px-3.5 py-3"
                    style={{
                      borderColor: isWinner ? 'var(--accent-gold)' : 'var(--border)',
                      backgroundColor: isWinner
                        ? 'var(--accent-gold-bg)'
                        : 'var(--surface-elevated)',
                    }}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                        style={{
                          backgroundColor: isWinner
                            ? 'var(--accent-gold)'
                            : 'var(--surface-muted)',
                          color: isWinner ? 'var(--accent-gold-ink)' : 'var(--text-secondary)',
                        }}
                      >
                        {isWinner ? (
                          <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          idx + 1
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="truncate font-semibold">{p.name}</p>
                          {p.id === highRollerId && (
                            <span
                              className="rounded-full px-1.5 py-0.5 text-[10px] font-bold"
                              style={{
                                backgroundColor: 'var(--accent-gold-bg)',
                                color: 'var(--accent-gold)',
                              }}
                            >
                              High Roller
                            </span>
                          )}
                          {p.id === steadyHandId && (
                            <span
                              className="rounded-full px-1.5 py-0.5 text-[10px] font-bold"
                              style={{
                                backgroundColor: 'color-mix(in srgb, var(--bank) 18%, transparent)',
                                color: 'var(--bank)',
                              }}
                            >
                              Steady Hand
                            </span>
                          )}
                          {p.id === riskTakerId && (
                            <span
                              className="rounded-full px-1.5 py-0.5 text-[10px] font-bold"
                              style={{
                                backgroundColor: 'var(--farkle-bg)',
                                color: 'var(--farkle)',
                              }}
                            >
                              Risk Taker
                            </span>
                          )}
                        </div>
                        <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                          Best turn {formatScore(p.highestTurn)} · {p.totalFarkles}{' '}
                          {p.totalFarkles === 1 ? 'Farkle' : 'Farkles'}
                        </p>
                      </div>
                    </div>
                    <span
                      className="tabular-nums text-lg font-bold shrink-0"
                      style={{
                        color: isWinner ? 'var(--accent-gold)' : 'var(--text-primary)',
                      }}
                    >
                      {formatScore(p.score)}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onRematch}
              className="touch-btn flex items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-sm font-bold shadow-md transition active:scale-[0.98]"
              style={{
                backgroundColor: 'var(--bank)',
                color: 'var(--bank-ink)',
              }}
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Rematch
            </button>
            <button
              type="button"
              onClick={onNewGame}
              className="touch-btn flex items-center justify-center gap-2 rounded-2xl border px-4 py-3.5 text-sm font-bold transition active:scale-[0.98]"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--surface)',
                color: 'var(--text-primary)',
              }}
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              New Game
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-lg flex-col">
      {/* Overlay-only visual feedback (never shifts buttons or blocks input) */}
      {vignetteKey > 0 && (
        <div
          key={vignetteKey}
          aria-hidden="true"
          className="animate-farkle-vignette pointer-events-none fixed inset-0 z-40"
          style={{
            boxShadow: 'inset 0 0 90px 26px rgba(228, 93, 77, 0.58)',
          }}
        />
      )}

      {stampBanner && (
        <div
          key={stampBanner.id}
          aria-live="polite"
          className="animate-stamp-pop pointer-events-none fixed top-[34%] left-1/2 z-50 rounded-2xl border-2 px-5 py-3 text-center shadow-2xl backdrop-blur-sm"
          style={{
            borderColor: stampBanner.tone === 'red' ? 'var(--farkle)' : 'var(--accent-gold)',
            backgroundColor:
              stampBanner.tone === 'red'
                ? 'rgba(38, 10, 8, 0.92)'
                : 'rgba(13, 34, 25, 0.92)',
          }}
        >
          <p
            className="font-display text-2xl font-black tracking-wide"
            style={{
              color: stampBanner.tone === 'red' ? 'var(--farkle)' : 'var(--accent-gold)',
            }}
          >
            {stampBanner.title}
          </p>
          {stampBanner.subtitle && (
            <p className="mt-0.5 text-xs font-semibold" style={{ color: '#f6f1e4' }}>
              {stampBanner.subtitle}
            </p>
          )}
        </div>
      )}

      {turnToast && (
        <div
          key={turnToast.id}
          aria-live="polite"
          className="animate-float-toast pointer-events-none fixed bottom-24 left-1/2 z-40 rounded-full border px-4 py-1.5 text-center shadow-xl"
          style={{
            borderColor:
              turnToast.tone === 'farkle'
                ? 'var(--farkle)'
                : turnToast.tone === 'big'
                  ? 'var(--accent-gold)'
                  : 'var(--bank)',
            backgroundColor:
              turnToast.tone === 'farkle'
                ? 'rgba(38, 10, 8, 0.94)'
                : 'rgba(13, 34, 25, 0.94)',
          }}
        >
          <span
            className="tabular-nums text-base font-black"
            style={{
              color:
                turnToast.tone === 'farkle'
                  ? 'var(--farkle)'
                  : turnToast.tone === 'big'
                    ? 'var(--accent-gold)'
                    : 'var(--bank)',
            }}
          >
            {turnToast.label}
          </span>
          {turnToast.sublabel && (
            <span className="ml-2 text-xs font-medium" style={{ color: '#f6f1e4' }}>
              {turnToast.sublabel}
            </span>
          )}
        </div>
      )}

      {/* Top Bar */}
      <header className="px-safe pt-safe flex items-center justify-between gap-2 pb-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <div key={dieTumbleKey} className={dieTumbleKey > 0 ? 'animate-die-tumble' : ''}>
            <DieFace value={5} size={24} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-display text-base font-bold leading-none">
                Round {game.round}
              </span>
              {game.round === 1 && (
                <button
                  type="button"
                  onClick={onOpenReorder}
                  aria-label="Reorder players"
                  className="touch-btn inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold shadow-sm transition active:scale-95"
                  style={{
                    borderColor: 'var(--accent-gold)',
                    backgroundColor: 'var(--accent-gold)',
                    color: 'var(--accent-gold-ink)',
                  }}
                >
                  <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
                  Order
                </button>
              )}
              {isFinalRound && (
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                  style={{
                    backgroundColor: 'var(--accent-gold)',
                    color: 'var(--accent-gold-ink)',
                  }}
                >
                  Final Round
                </span>
              )}
              {wakeLockActive && (
                <span
                  className="inline-flex items-center"
                  title="Screen wake lock active"
                  style={{ color: 'var(--accent-gold)' }}
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="sr-only">Screen kept awake</span>
                </span>
              )}
            </div>
            <p className="mt-0.5 text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
              Goal {formatScore(game.settings.targetScore)}
              {game.settings.openingScore > 0
                ? ` · Open ${formatScore(game.settings.openingScore)}`
                : ''}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onRequestEndGame}
            aria-label="End or restart game"
            className="touch-btn flex h-9 w-9 items-center justify-center rounded-xl border transition active:scale-95"
            style={{
              borderColor: 'var(--border)',
              backgroundColor: 'var(--surface)',
              color: 'var(--text-secondary)',
            }}
          >
            <Home className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onOpenRules}
            aria-label="Rules reference"
            className="touch-btn flex h-9 w-9 items-center justify-center rounded-xl border transition active:scale-95"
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
            onClick={onOpenHistory}
            aria-label="Turn history"
            className="touch-btn relative flex h-9 w-9 items-center justify-center rounded-xl border transition active:scale-95"
            style={{
              borderColor: 'var(--border)',
              backgroundColor: 'var(--surface)',
              color: 'var(--text-secondary)',
            }}
          >
            <History className="h-4 w-4" aria-hidden="true" />
            {game.turns.length > 0 && (
              <span
                className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold tabular-nums"
                style={{
                  backgroundColor: 'var(--surface-pressed)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-strong)',
                }}
              >
                {game.turns.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Settings"
            className="touch-btn flex h-9 w-9 items-center justify-center rounded-xl border transition active:scale-95"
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

      {/* Scoreboard */}
      <main className="px-safe flex-1 space-y-3 pb-32">
        <section
          aria-label="Scoreboard"
          className={`grid gap-2 ${
            game.players.length <= 2
              ? 'grid-cols-2'
              : game.players.length === 3
                ? 'grid-cols-3'
                : 'grid-cols-2'
          }`}
        >
          {game.players.map((p, idx) => {
            const isActive = idx === game.currentPlayerIndex;
            const isLeader = maxScore > 0 && p.score === maxScore;
            const isOnThinIce = isActive && p.consecutiveFarkles >= 2;
            const isShaking = shakePlayer?.id === p.id;
            const pct = Math.min(100, Math.round((p.score / game.settings.targetScore) * 100));

            return (
              <button
                key={isShaking ? `${p.id}-${shakePlayer.key}` : p.id}
                type="button"
                onClick={() => {
                  if (!isActive && pendingPoints === 0) {
                    onJumpToPlayer(idx);
                  }
                }}
                aria-current={isActive ? 'true' : undefined}
                className={`relative flex flex-col justify-between overflow-hidden rounded-2xl border p-3 text-left transition active:scale-[0.98] ${
                  isShaking ? 'animate-card-shake' : isOnThinIce ? 'animate-thin-ice' : ''
                }`}
                style={{
                  borderColor: isOnThinIce
                    ? 'var(--farkle)'
                    : isActive
                      ? 'var(--accent-gold)'
                      : 'var(--border)',
                  backgroundColor: isActive ? 'var(--surface-elevated)' : 'var(--surface)',
                  boxShadow:
                    isActive && !isOnThinIce
                      ? '0 0 0 1px var(--accent-gold), 0 6px 18px rgba(0,0,0,0.22)'
                      : undefined,
                }}
              >
                <div className="flex items-start justify-between gap-1.5">
                  <span
                    className="truncate text-xs font-bold leading-tight"
                    style={{ color: isActive ? 'var(--accent-gold)' : 'var(--text-primary)' }}
                  >
                    {p.name}
                  </span>
                  {isLeader && (
                    <Crown
                      key={crownHopKey}
                      className={`h-3.5 w-3.5 shrink-0 ${crownHopKey > 0 ? 'animate-crown-hop' : ''}`}
                      style={{ color: 'var(--accent-gold)' }}
                      aria-label="Leader"
                    />
                  )}
                </div>

                <div className="mt-1.5 flex items-baseline justify-between gap-1">
                  <AnimatedScore value={p.score} className="text-xl font-bold leading-none" />
                  {isActive && pendingPoints > 0 && (
                    <span
                      className="tabular-nums text-xs font-bold"
                      style={{ color: 'var(--bank)' }}
                    >
                      +{formatScore(pendingPoints)}
                    </span>
                  )}
                </div>

                {/* Progress bar */}
                <div
                  className="mt-2 h-1 w-full overflow-hidden rounded-full"
                  style={{ backgroundColor: 'var(--surface-muted)' }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: isActive ? 'var(--accent-gold)' : 'var(--bank)',
                    }}
                  />
                </div>

                {/* Status footer */}
                <div className="mt-1.5 flex items-center justify-between gap-1 text-[10px]">
                  <span style={{ color: 'var(--text-muted)' }}>
                    {!p.isOnBoard && game.settings.openingScore > 0
                      ? `Needs ${formatScore(game.settings.openingScore)}`
                      : isActive
                        ? 'Rolling'
                        : `${pct}%`}
                  </span>
                  {p.consecutiveFarkles > 0 && (
                    <span
                      className="flex items-center gap-0.5 font-semibold"
                      style={{ color: 'var(--farkle)' }}
                      title={`${p.consecutiveFarkles} consecutive Farkle(s)`}
                    >
                      {Array.from({ length: p.consecutiveFarkles }).map((_, i) => (
                        <span
                          key={i}
                          className="inline-block h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: 'var(--farkle)' }}
                        />
                      ))}
                      <span>F</span>
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </section>

        {/* Active Turn Banner (fixed height) */}
        <section className="surface-elevated rounded-2xl p-3.5 transition-colors">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p
                className="text-[11px] font-semibold uppercase tracking-wider"
                style={{ color: 'var(--accent-gold)' }}
              >
                {currentPlayer?.name}&apos;s Turn
              </p>
              <div className="mt-0.5 flex items-baseline gap-2">
                <span className="tabular-nums font-display text-3xl font-bold leading-none">
                  +{formatScore(pendingPoints)}
                </span>
                <span
                  className="text-xs font-medium"
                  style={{ color: isHotDice ? 'var(--accent-gold)' : 'var(--text-muted)' }}
                >
                  {pendingPoints === 0
                    ? 'Tap combos below'
                    : isHotDice
                      ? 'Hot Dice! Roll all 6!'
                      : `${diceRemaining} ${diceRemaining === 1 ? 'die' : 'dice'} left`}
                </span>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {pendingPoints > 0 && (
                <button
                  type="button"
                  onClick={onClearPendingCombos}
                  className="touch-btn rounded-xl border px-3 py-2 text-xs font-semibold transition active:scale-95"
                  style={{
                    borderColor: 'var(--border)',
                    backgroundColor: 'var(--surface-muted)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowManual((v) => !v)}
                aria-expanded={showManual}
                className="touch-btn flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition active:scale-95"
                style={{
                  borderColor: 'var(--accent-gold)',
                  backgroundColor: showManual ? 'var(--accent-gold)' : 'var(--accent-gold-bg)',
                  color: showManual ? 'var(--accent-gold-ink)' : 'var(--accent-gold)',
                }}
              >
                <Keyboard className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{showManual ? 'Done' : 'Custom Score'}</span>
              </button>
            </div>
          </div>
        </section>

        {/* Quick Combo Buttons */}
        <section aria-label="Scoring combinations" className="space-y-3">
          {/* Singles */}
          <div>
            <h2
              className="mb-1.5 px-0.5 text-[11px] font-bold uppercase tracking-wider"
              style={{ color: 'var(--text-muted)' }}
            >
              Singles
            </h2>

            <div className="grid grid-cols-2 gap-2">
              {singles.map((combo) => (
                <button
                  key={combo.id}
                  type="button"
                  onClick={() => onAddCombo(combo)}
                  className="combo-btn touch-btn flex items-center justify-between gap-2 rounded-2xl px-3.5 py-3 text-left"
                >
                  <span className="flex items-center gap-2.5 font-semibold">
                    {combo.diceFaces?.[0] && <DieFace value={combo.diceFaces[0]} size={28} />}
                    <span>{combo.shortLabel}</span>
                  </span>
                  <span
                    className="tabular-nums text-base font-bold"
                    style={{ color: 'var(--accent-gold)' }}
                  >
                    +{formatScore(combo.points)}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Triplets */}
          <div>
            <h2
              className="mb-1.5 px-0.5 text-[11px] font-bold uppercase tracking-wider"
              style={{ color: 'var(--text-muted)' }}
            >
              Three of a Kind
            </h2>
            <div className="grid grid-cols-3 gap-2">
              {triplets.map((combo) => (
                <button
                  key={combo.id}
                  type="button"
                  onClick={() => onAddCombo(combo)}
                  className="combo-btn touch-btn flex flex-col items-center justify-center gap-1 rounded-2xl px-2 py-2.5 text-center"
                >
                  <span className="flex items-center gap-0.5">
                    {combo.diceFaces?.map((f, i) => (
                      <DieFace key={i} value={f} size={18} />
                    ))}
                  </span>
                  <span
                    className="tabular-nums text-sm font-bold leading-none"
                    style={{ color: 'var(--accent-gold)' }}
                  >
                    +{formatScore(combo.points)}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Special combos */}
          <div>
            <h2
              className="mb-1.5 px-0.5 text-[11px] font-bold uppercase tracking-wider"
              style={{ color: 'var(--text-muted)' }}
            >
              Special Combos
            </h2>
            <div className="grid grid-cols-2 gap-2">
              {specials.map((combo) => (
                <button
                  key={combo.id}
                  type="button"
                  onClick={() => onAddCombo(combo)}
                  className="combo-btn touch-btn flex items-center justify-between gap-2 rounded-2xl px-3 py-2.5 text-left"
                >
                  <span className="text-xs font-semibold leading-tight">{combo.shortLabel}</span>
                  <span
                    className="tabular-nums shrink-0 text-sm font-bold"
                    style={{ color: 'var(--accent-gold)' }}
                  >
                    +{formatScore(combo.points)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Dynamic turn details below combos so scoring buttons never shift */}
        {(showManual || canBuildOnPrevious || isNextFarklePenalty || game.pendingCombos.length > 0) && (
          <section className="space-y-2.5">
            {showManual && (
              <div
                className="space-y-2 rounded-xl border p-2.5"
                style={{
                  borderColor: 'var(--accent-gold)',
                  backgroundColor: 'var(--surface-elevated)',
                }}
              >
                <form onSubmit={handleManualSubmit} className="flex gap-2">
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    enterKeyHint="done"
                    value={manualValue}
                    onChange={(e) => setManualValue(e.target.value)}
                    placeholder="Type turn score (e.g. 650)"
                    autoFocus
                    className="touch-btn min-w-0 flex-1 rounded-xl border px-3.5 py-2.5 text-lg font-bold tabular-nums focus:outline-none"
                    style={{
                      borderColor: 'var(--border-strong)',
                      backgroundColor: 'var(--surface-muted)',
                      color: 'var(--text-primary)',
                    }}
                    aria-label="Custom points"
                  />
                  <button
                    type="submit"
                    disabled={!manualValue || parseInt(manualValue, 10) <= 0}
                    className="touch-btn flex shrink-0 items-center gap-1 rounded-xl px-4 py-2.5 text-sm font-bold transition active:scale-95 disabled:opacity-40"
                    style={{
                      backgroundColor: 'var(--accent-gold)',
                      color: 'var(--accent-gold-ink)',
                    }}
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Add
                  </button>
                </form>
                <div className="grid grid-cols-4 gap-1.5">
                  {[50, 100, 500, 1000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => handleManualKeyQuick(amt)}
                      className="touch-btn rounded-lg border py-1.5 text-xs font-bold tabular-nums transition active:scale-95"
                      style={{
                        borderColor: 'var(--border)',
                        backgroundColor: 'var(--surface-muted)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      +{formatScore(amt)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {canBuildOnPrevious && previousTurn && (
              <button
                type="button"
                onClick={onBuildOnPrevious}
                className="touch-btn flex w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs font-bold transition active:scale-[0.98]"
                style={{
                  borderColor: 'var(--bank)',
                  backgroundColor: 'color-mix(in srgb, var(--bank) 16%, transparent)',
                  color: 'var(--text-primary)',
                }}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <CornerDownRight
                    className="h-4 w-4 shrink-0"
                    style={{ color: 'var(--bank)' }}
                    aria-hidden="true"
                  />
                  <span className="truncate">
                    Build on {previousTurn.playerName}&apos;s score
                  </span>
                </span>
                <span
                  className="tabular-nums shrink-0 rounded-lg px-2 py-0.5 text-xs font-bold"
                  style={{
                    backgroundColor: 'var(--bank)',
                    color: 'var(--bank-ink)',
                  }}
                >
                  Start +{formatScore(previousTurn.points)}
                </span>
              </button>
            )}

            {isNextFarklePenalty && (
              <div
                className="flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold"
                style={{
                  borderColor: 'rgba(228, 93, 77, 0.45)',
                  backgroundColor: 'var(--farkle-bg)',
                  color: 'var(--farkle)',
                }}
              >
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                Danger: Next Farkle costs −{formatScore(game.settings.threeFarklesPenaltyAmount)} pts!
              </div>
            )}

            {game.pendingCombos.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {game.pendingCombos.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onRemovePendingCombo(item.id)}
                    aria-label={`Remove ${item.label} (${item.points} points)`}
                    className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition active:scale-95"
                    style={{
                      borderColor: 'var(--border-strong)',
                      backgroundColor: 'var(--surface-elevated)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <span>{item.label}</span>
                    <span className="tabular-nums" style={{ color: 'var(--accent-gold)' }}>
                      +{formatScore(item.points)}
                    </span>
                    <X className="h-3 w-3 opacity-70" aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {/* Bottom Action Bar */}
      <footer
        className="fixed right-0 bottom-0 left-0 z-20 border-t backdrop-blur-md"
        style={{
          borderColor: 'var(--border-strong)',
          backgroundColor: 'color-mix(in srgb, var(--bg-canvas) 90%, transparent)',
        }}
      >
        <div className="px-safe pb-safe mx-auto flex w-full max-w-lg items-center gap-2 pt-2.5">
          <button
            type="button"
            onClick={pendingPoints > 0 ? onClearPendingCombos : onUndoLastTurn}
            disabled={pendingPoints === 0 && game.turns.length === 0}
            aria-label={pendingPoints > 0 ? 'Clear turn' : 'Undo last turn'}
            className="touch-btn flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl border transition active:scale-95 disabled:opacity-35"
            style={{
              borderColor: 'var(--border-strong)',
              backgroundColor: 'var(--surface)',
              color: 'var(--text-secondary)',
            }}
          >
            <RotateCcw className="h-5 w-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onFarkle}
            className="touch-btn flex h-13 flex-1 flex-col items-center justify-center rounded-2xl border px-3 font-bold transition active:scale-[0.97]"
            style={{
              borderColor: 'var(--farkle)',
              backgroundColor: 'var(--farkle-bg)',
              color: 'var(--farkle)',
            }}
          >
            <span className="text-sm leading-none">Farkle!</span>
            {isNextFarklePenalty && (
              <span className="mt-0.5 text-[10px] font-semibold leading-none tabular-nums">
                −{formatScore(game.settings.threeFarklesPenaltyAmount)} pts
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onBank}
            disabled={!canBank}
            className="touch-btn flex h-13 flex-[1.5] flex-col items-center justify-center rounded-2xl px-4 font-bold shadow-lg transition active:scale-[0.97] disabled:opacity-40"
            style={{
              backgroundColor: 'var(--bank)',
              color: 'var(--bank-ink)',
            }}
          >
            <span className="text-sm leading-none">
              {pendingPoints > 0 ? `Bank +${formatScore(pendingPoints)}` : 'Bank'}
            </span>
            {needsToOpen && pendingPoints > 0 && !meetsOpening && (
              <span className="mt-0.5 text-[10px] font-semibold leading-none opacity-90">
                Need {formatScore(game.settings.openingScore)} to open
              </span>
            )}
          </button>
        </div>
      </footer>
    </div>
  );
}
