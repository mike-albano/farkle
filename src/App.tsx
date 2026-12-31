import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import type {
  ActiveGame,
  AppPreferences,
  CompletedGame,
  GameSettings,
  ScoringComboDef,
  TurnEntry,
} from './types';
import {
  DEFAULT_SETTINGS,
  computeWinnerIds,
  createId,
  createNewGame,
  recalculatePlayersFromTurns,
} from './rules';
import {
  loadActiveGame,
  loadHistory,
  loadPreferences,
  loadRoster,
  saveActiveGame,
  saveHistory,
  savePreferences,
  saveRoster,
} from './storage';
import {
  playBank,
  playComboAdd,
  playFarkle,
  playHotDice,
  playTap,
  playVictory,
  preloadAdultSounds,
} from './audio';
import { useTheme } from './hooks/useTheme';
import { useWakeLock } from './hooks/useWakeLock';
import { SetupView } from './components/SetupView';
import { GameView } from './components/GameView';
import { StatsView } from './components/StatsView';
import { RulesModal } from './components/RulesModal';
import { HistoryModal } from './components/HistoryModal';
import { SettingsModal } from './components/SettingsModal';
import { ReorderPlayersModal } from './components/ReorderPlayersModal';
import { Modal } from './components/Modal';

type Screen = 'setup' | 'game' | 'stats';

export function App() {
  const [activeGame, setActiveGame] = useState<ActiveGame | null>(() => loadActiveGame());
  const [history, setHistory] = useState<CompletedGame[]>(() => loadHistory());
  const [roster, setRoster] = useState<string[]>(() => loadRoster());
  const [prefs, setPrefs] = useState<AppPreferences>(() => loadPreferences());
  const [screen, setScreen] = useState<Screen>(() => {
    const saved = loadActiveGame();
    return saved && !saved.isComplete ? 'game' : 'setup';
  });

  const [rulesOpen, setRulesOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [reorderOpen, setReorderOpen] = useState(false);
  const [endConfirmOpen, setEndConfirmOpen] = useState(false);
  const [adultWarningOpen, setAdultWarningOpen] = useState(false);

  const handleExternalTheme = useCallback((theme: AppPreferences['theme']) => {
    setPrefs((prev) => ({ ...prev, theme }));
  }, []);

  useTheme(prefs.theme, handleExternalTheme);

  const wakeLock = useWakeLock(prefs.wakeLockEnabled && screen === 'game' && !activeGame?.isComplete);

  useEffect(() => {
    saveActiveGame(activeGame);
  }, [activeGame]);

  useEffect(() => {
    saveHistory(history);
  }, [history]);

  useEffect(() => {
    saveRoster(roster);
  }, [roster]);

  useEffect(() => {
    savePreferences(prefs);
  }, [prefs]);

  useEffect(() => {
    if (prefs.adultMode && prefs.soundEnabled) {
      preloadAdultSounds().catch(() => {});
    }
  }, [prefs.adultMode, prefs.soundEnabled]);

  const updatePrefs = useCallback((patch: Partial<AppPreferences>) => {
    setPrefs((prev) => ({ ...prev, ...patch }));
  }, []);

  const archiveCompletedGame = useCallback((game: ActiveGame) => {
    const completed: CompletedGame = {
      id: game.id,
      createdAt: game.createdAt,
      completedAt: Date.now(),
      settings: game.settings,
      players: game.players.map((p) => ({
        id: p.id,
        name: p.name,
        score: p.score,
        totalFarkles: p.totalFarkles,
        highestTurn: p.highestTurn,
        turnsPlayed: p.turnsPlayed,
        bankedTurns: p.bankedTurns,
        isWinner: game.winnerIds.includes(p.id),
      })),
      rounds: game.round,
      turns: game.turns,
    };
    setHistory((prev) => [completed, ...prev.filter((g) => g.id !== completed.id)].slice(0, 200));
  }, []);

  const handleStartGame = useCallback(
    (playerNames: string[], settings: GameSettings) => {
      playTap(prefs.soundEnabled, prefs.hapticsEnabled);
      const game = createNewGame(playerNames, settings);
      setRoster((prev) => Array.from(new Set([...playerNames, ...prev])).slice(0, 24));
      setActiveGame(game);
      setScreen('game');
    },
    [prefs.hapticsEnabled, prefs.soundEnabled]
  );

  const handleRematch = useCallback(() => {
    if (!activeGame) return;
    playTap(prefs.soundEnabled, prefs.hapticsEnabled);
    const game = createNewGame(
      activeGame.players.map((p) => p.name),
      activeGame.settings
    );
    setActiveGame(game);
    setScreen('game');
  }, [activeGame, prefs.hapticsEnabled, prefs.soundEnabled]);

  const handleAddCombo = useCallback(
    (combo: ScoringComboDef) => {
      setActiveGame((prev) => {
        if (!prev || prev.isComplete) return prev;
        const prevDice = prev.pendingCombos.reduce((s, c) => s + c.diceCount, 0);
        const nextDice = prevDice + combo.diceCount;
        if (nextDice > 0 && nextDice % 6 === 0) {
          playHotDice(prefs.soundEnabled, prefs.hapticsEnabled);
        } else {
          playComboAdd(prefs.soundEnabled, prefs.hapticsEnabled, prev.pendingCombos.length);
        }
        return {
          ...prev,
          updatedAt: Date.now(),
          pendingCombos: [
            ...prev.pendingCombos,
            {
              id: createId(),
              comboId: combo.id,
              label: combo.shortLabel,
              points: combo.points,
              diceCount: combo.diceCount,
            },
          ],
        };
      });
    },
    [prefs.hapticsEnabled, prefs.soundEnabled]
  );

  const handleAddManualPoints = useCallback(
    (points: number) => {
      playComboAdd(prefs.soundEnabled, prefs.hapticsEnabled);
      setActiveGame((prev) => {
        if (!prev || prev.isComplete) return prev;
        return {
          ...prev,
          updatedAt: Date.now(),
          pendingCombos: [
            ...prev.pendingCombos,
            {
              id: createId(),
              comboId: 'manual',
              label: `Custom (${points})`,
              points,
              diceCount: 0,
            },
          ],
        };
      });
    },
    [prefs.hapticsEnabled, prefs.soundEnabled]
  );

  const handleBuildOnPrevious = useCallback(() => {
    playComboAdd(prefs.soundEnabled, prefs.hapticsEnabled);
    setActiveGame((prev) => {
      if (!prev || prev.isComplete) return prev;
      const currentPlayer = prev.players[prev.currentPlayerIndex];
      const previousTurn = [...prev.turns]
        .reverse()
        .find((t) => t.type !== 'penalty');
      if (
        !previousTurn ||
        previousTurn.type !== 'bank' ||
        previousTurn.points <= 0 ||
        previousTurn.playerId === currentPlayer?.id
      ) {
        return prev;
      }
      const carriedDice = previousTurn.combos.reduce((s, c) => s + c.diceCount, 0);
      return {
        ...prev,
        updatedAt: Date.now(),
        pendingCombos: [
          {
            id: createId(),
            comboId: 'manual',
            label: `Built on ${previousTurn.playerName}`,
            points: previousTurn.points,
            diceCount: carriedDice,
          },
        ],
      };
    });
  }, [prefs.hapticsEnabled, prefs.soundEnabled]);

  const handleRemovePendingCombo = useCallback(
    (id: string) => {
      playTap(prefs.soundEnabled, prefs.hapticsEnabled);
      setActiveGame((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          updatedAt: Date.now(),
          pendingCombos: prev.pendingCombos.filter((c) => c.id !== id),
        };
      });
    },
    [prefs.hapticsEnabled, prefs.soundEnabled]
  );

  const handleClearPendingCombos = useCallback(() => {
    playTap(prefs.soundEnabled, prefs.hapticsEnabled);
    setActiveGame((prev) => {
      if (!prev) return prev;
      return { ...prev, updatedAt: Date.now(), pendingCombos: [] };
    });
  }, [prefs.hapticsEnabled, prefs.soundEnabled]);

  const advanceTurn = useCallback(
    (
      game: ActiveGame,
      updatedTurns: TurnEntry[],
      updatedPlayers: ActiveGame['players']
    ): ActiveGame => {
      const playerCount = updatedPlayers.length;
      const currentIdx = game.currentPlayerIndex;
      const currentPlayer = updatedPlayers[currentIdx];

      let finalRoundTriggeredBy = game.finalRoundTriggeredBy;
      let finalRoundStarterIndex = game.finalRoundStarterIndex;
      let isComplete = false;
      let winnerIds: string[] = [];

      const reachedTarget = currentPlayer.score >= game.settings.targetScore;

      if (reachedTarget && !finalRoundTriggeredBy) {
        if (!game.settings.finalRoundEnabled) {
          isComplete = true;
          winnerIds = computeWinnerIds(updatedPlayers);
        } else {
          finalRoundTriggeredBy = currentPlayer.id;
          finalRoundStarterIndex = currentIdx;
        }
      }

      const nextIndex = (currentIdx + 1) % playerCount;
      const nextRound = nextIndex === 0 ? game.round + 1 : game.round;

      if (
        !isComplete &&
        finalRoundStarterIndex !== null &&
        nextIndex === finalRoundStarterIndex
      ) {
        isComplete = true;
        winnerIds = computeWinnerIds(updatedPlayers);
      }

      return {
        ...game,
        updatedAt: Date.now(),
        players: updatedPlayers,
        turns: updatedTurns,
        pendingCombos: [],
        currentPlayerIndex: isComplete ? currentIdx : nextIndex,
        round: isComplete ? game.round : nextRound,
        finalRoundTriggeredBy,
        finalRoundStarterIndex,
        isComplete,
        winnerIds,
      };
    },
    []
  );

  const handleBank = useCallback(() => {
    if (!activeGame || activeGame.isComplete) return;
    const player = activeGame.players[activeGame.currentPlayerIndex];
    const points = activeGame.pendingCombos.reduce((s, c) => s + c.points, 0);
    if (points <= 0) return;
    if (!player.isOnBoard && activeGame.settings.openingScore > 0 && points < activeGame.settings.openingScore) {
      return;
    }

    const turn: TurnEntry = {
      id: createId(),
      round: activeGame.round,
      playerId: player.id,
      playerName: player.name,
      type: 'bank',
      points,
      combos: activeGame.pendingCombos,
      scoreBefore: player.score,
      scoreAfter: player.score + points,
      timestamp: Date.now(),
    };

    const nextTurns = [...activeGame.turns, turn];
    const nextPlayers = recalculatePlayersFromTurns(
      activeGame.players.map((p) => ({ id: p.id, name: p.name })),
      nextTurns,
      activeGame.settings
    );
    const nextGame = advanceTurn(activeGame, nextTurns, nextPlayers);

    if (nextGame.isComplete) {
      playVictory(prefs.soundEnabled, prefs.hapticsEnabled);
      archiveCompletedGame(nextGame);
    } else {
      playBank(prefs.soundEnabled, prefs.hapticsEnabled, points, prefs.adultMode);
    }

    setActiveGame(nextGame);
  }, [activeGame, advanceTurn, archiveCompletedGame, prefs.adultMode, prefs.hapticsEnabled, prefs.soundEnabled]);

  const handleFarkle = useCallback(() => {
    if (!activeGame || activeGame.isComplete) return;
    const player = activeGame.players[activeGame.currentPlayerIndex];
    const now = Date.now();

    const farkleTurn: TurnEntry = {
      id: createId(),
      round: activeGame.round,
      playerId: player.id,
      playerName: player.name,
      type: 'farkle',
      points: 0,
      combos: [],
      scoreBefore: player.score,
      scoreAfter: player.score,
      timestamp: now,
    };

    const nextTurns: TurnEntry[] = [...activeGame.turns, farkleTurn];

    const willTriggerPenalty =
      activeGame.settings.threeFarklesPenalty && player.consecutiveFarkles + 1 >= 3;

    if (willTriggerPenalty) {
      const penaltyAmt = Math.min(player.score, activeGame.settings.threeFarklesPenaltyAmount);
      const penaltyTurn: TurnEntry = {
        id: createId(),
        round: activeGame.round,
        playerId: player.id,
        playerName: player.name,
        type: 'penalty',
        points: -penaltyAmt,
        combos: [],
        scoreBefore: player.score,
        scoreAfter: Math.max(0, player.score - penaltyAmt),
        timestamp: now + 1,
      };
      nextTurns.push(penaltyTurn);
    }

    const nextPlayers = recalculatePlayersFromTurns(
      activeGame.players.map((p) => ({ id: p.id, name: p.name })),
      nextTurns,
      activeGame.settings
    );
    const nextGame = advanceTurn(activeGame, nextTurns, nextPlayers);

    if (nextGame.isComplete) {
      playVictory(prefs.soundEnabled, prefs.hapticsEnabled);
      archiveCompletedGame(nextGame);
    } else {
      playFarkle(prefs.soundEnabled, prefs.hapticsEnabled, prefs.adultMode);
    }

    setActiveGame(nextGame);
  }, [activeGame, advanceTurn, archiveCompletedGame, prefs.adultMode, prefs.hapticsEnabled, prefs.soundEnabled]);

  const handleUndoLastTurn = useCallback(() => {
    if (!activeGame || activeGame.turns.length === 0) return;
    playTap(prefs.soundEnabled, prefs.hapticsEnabled);

    const nextTurns = [...activeGame.turns];
    const last = nextTurns.pop();
    if (last?.type === 'penalty' && nextTurns.length > 0) {
      const prevTurn = nextTurns[nextTurns.length - 1];
      if (prevTurn.playerId === last.playerId && prevTurn.type === 'farkle') {
        nextTurns.pop();
      }
    }

    const nextPlayers = recalculatePlayersFromTurns(
      activeGame.players.map((p) => ({ id: p.id, name: p.name })),
      nextTurns,
      activeGame.settings
    );

    const prevIndex =
      (activeGame.currentPlayerIndex - 1 + activeGame.players.length) % activeGame.players.length;
    const prevRound =
      !activeGame.isComplete && activeGame.currentPlayerIndex === 0 && activeGame.round > 1
        ? activeGame.round - 1
        : activeGame.round;

    const restoredIndex = activeGame.isComplete ? activeGame.currentPlayerIndex : prevIndex;

    const someoneAboveTarget = nextPlayers.some((p) => p.score >= activeGame.settings.targetScore);

    setActiveGame({
      ...activeGame,
      updatedAt: Date.now(),
      players: nextPlayers,
      turns: nextTurns,
      pendingCombos: [],
      currentPlayerIndex: restoredIndex,
      round: prevRound,
      finalRoundTriggeredBy: someoneAboveTarget ? activeGame.finalRoundTriggeredBy : null,
      finalRoundStarterIndex: someoneAboveTarget ? activeGame.finalRoundStarterIndex : null,
      isComplete: false,
      winnerIds: [],
    });
  }, [activeGame, prefs.hapticsEnabled, prefs.soundEnabled]);

  const handleEditTurn = useCallback(
    (turnId: string, newType: 'bank' | 'farkle', newPoints: number) => {
      if (!activeGame) return;
      playTap(prefs.soundEnabled, prefs.hapticsEnabled);
      const nextTurns = activeGame.turns.map((t) => {
        if (t.id !== turnId) return t;
        return {
          ...t,
          type: newType,
          points: newType === 'farkle' ? 0 : newPoints,
          combos:
            newType === 'farkle'
              ? []
              : [
                  {
                    id: createId(),
                    comboId: 'manual' as const,
                    label: `Edited (${newPoints})`,
                    points: newPoints,
                    diceCount: 0,
                  },
                ],
        };
      });
      const nextPlayers = recalculatePlayersFromTurns(
        activeGame.players.map((p) => ({ id: p.id, name: p.name })),
        nextTurns,
        activeGame.settings
      );
      setActiveGame({
        ...activeGame,
        updatedAt: Date.now(),
        turns: nextTurns,
        players: nextPlayers,
        winnerIds: activeGame.isComplete ? computeWinnerIds(nextPlayers) : activeGame.winnerIds,
      });
    },
    [activeGame, prefs.hapticsEnabled, prefs.soundEnabled]
  );

  const handleDeleteTurn = useCallback(
    (turnId: string) => {
      if (!activeGame) return;
      playTap(prefs.soundEnabled, prefs.hapticsEnabled);
      const nextTurns = activeGame.turns.filter((t) => t.id !== turnId);
      const nextPlayers = recalculatePlayersFromTurns(
        activeGame.players.map((p) => ({ id: p.id, name: p.name })),
        nextTurns,
        activeGame.settings
      );
      setActiveGame({
        ...activeGame,
        updatedAt: Date.now(),
        turns: nextTurns,
        players: nextPlayers,
        winnerIds: activeGame.isComplete ? computeWinnerIds(nextPlayers) : activeGame.winnerIds,
      });
    },
    [activeGame, prefs.hapticsEnabled, prefs.soundEnabled]
  );

  const handleJumpToPlayer = useCallback(
    (index: number) => {
      playTap(prefs.soundEnabled, prefs.hapticsEnabled);
      setActiveGame((prev) => {
        if (!prev || prev.isComplete) return prev;
        return { ...prev, currentPlayerIndex: index, pendingCombos: [] };
      });
    },
    [prefs.hapticsEnabled, prefs.soundEnabled]
  );

  const handleReorderPlayers = useCallback(
    (orderedPlayerIds: string[]) => {
      playTap(prefs.soundEnabled, prefs.hapticsEnabled);
      setActiveGame((prev) => {
        if (!prev) return prev;
        const byId = new Map(prev.players.map((p) => [p.id, p]));
        const reordered = orderedPlayerIds
          .map((id) => byId.get(id))
          .filter((p): p is NonNullable<typeof p> => Boolean(p));
        if (reordered.length !== prev.players.length) return prev;

        const currentPlayerId = prev.players[prev.currentPlayerIndex]?.id;
        const nextCurrentIdx = Math.max(
          0,
          reordered.findIndex((p) => p.id === currentPlayerId)
        );

        let nextStarterIdx = prev.finalRoundStarterIndex;
        if (prev.finalRoundStarterIndex !== null) {
          const starterId = prev.players[prev.finalRoundStarterIndex]?.id;
          const found = reordered.findIndex((p) => p.id === starterId);
          nextStarterIdx = found >= 0 ? found : nextCurrentIdx;
        }

        return {
          ...prev,
          updatedAt: Date.now(),
          players: reordered,
          currentPlayerIndex: nextCurrentIdx,
          finalRoundStarterIndex: nextStarterIdx,
        };
      });
    },
    [prefs.hapticsEnabled, prefs.soundEnabled]
  );

  const handleAbandonGame = useCallback(() => {
    playTap(prefs.soundEnabled, prefs.hapticsEnabled);
    setEndConfirmOpen(false);
    setActiveGame(null);
    setScreen('setup');
  }, [prefs.hapticsEnabled, prefs.soundEnabled]);

  const handleRestartConfirmed = useCallback(() => {
    if (!activeGame) return;
    playTap(prefs.soundEnabled, prefs.hapticsEnabled);
    setEndConfirmOpen(false);
    const game = createNewGame(
      activeGame.players.map((p) => p.name),
      activeGame.settings
    );
    setActiveGame(game);
    setScreen('game');
  }, [activeGame, prefs.hapticsEnabled, prefs.soundEnabled]);

  const currentSettings = activeGame?.settings ?? DEFAULT_SETTINGS;

  return (
    <>
      {screen === 'setup' && (
        <SetupView
          activeGame={activeGame}
          onResumeGame={() => {
            playTap(prefs.soundEnabled, prefs.hapticsEnabled);
            setScreen('game');
          }}
          onStartGame={handleStartGame}
          defaultSettings={DEFAULT_SETTINGS}
          roster={roster}
          onOpenRules={() => setRulesOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenStats={() => setScreen('stats')}
          historyCount={history.length}
          adultMode={prefs.adultMode}
          onToggleAdultMode={(next) => {
            if (next) {
              setAdultWarningOpen(true);
            } else {
              updatePrefs({ adultMode: false });
            }
          }}
        />
      )}

      {screen === 'game' && activeGame && (
        <GameView
          game={activeGame}
          onAddCombo={handleAddCombo}
          onAddManualPoints={handleAddManualPoints}
          onBuildOnPrevious={handleBuildOnPrevious}
          onRemovePendingCombo={handleRemovePendingCombo}
          onClearPendingCombos={handleClearPendingCombos}
          onBank={handleBank}
          onFarkle={handleFarkle}
          onUndoLastTurn={handleUndoLastTurn}
          onOpenRules={() => setRulesOpen(true)}
          onOpenHistory={() => setHistoryOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenReorder={() => setReorderOpen(true)}
          onRematch={handleRematch}
          onNewGame={() => setScreen('setup')}
          onRequestEndGame={() => setEndConfirmOpen(true)}
          onJumpToPlayer={handleJumpToPlayer}
          wakeLockActive={wakeLock.active}
        />
      )}

      {screen === 'stats' && (
        <StatsView
          history={history}
          onBack={() => setScreen(activeGame && !activeGame.isComplete ? 'game' : 'setup')}
          onClearHistory={() => setHistory([])}
        />
      )}

      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} settings={currentSettings} />

      {activeGame && (
        <HistoryModal
          open={historyOpen}
          onClose={() => setHistoryOpen(false)}
          turns={activeGame.turns}
          onUndoLast={handleUndoLastTurn}
          onEditTurn={handleEditTurn}
          onDeleteTurn={handleDeleteTurn}
        />
      )}

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        prefs={prefs}
        onUpdatePrefs={updatePrefs}
        wakeLockSupported={wakeLock.supported}
        wakeLockActive={wakeLock.active}
        hasActiveGame={Boolean(activeGame && !activeGame.isComplete)}
        onReturnToSetup={() => setScreen('setup')}
        onRequestReorder={() => setReorderOpen(true)}
        onRequestRestart={() => setEndConfirmOpen(true)}
        onRequestEndGame={() => setEndConfirmOpen(true)}
        onRequestEnableAdultMode={() => setAdultWarningOpen(true)}
      />

      {activeGame && (
        <ReorderPlayersModal
          open={reorderOpen}
          onClose={() => setReorderOpen(false)}
          players={activeGame.players}
          currentPlayerId={activeGame.players[activeGame.currentPlayerIndex]?.id ?? null}
          onSaveOrder={handleReorderPlayers}
        />
      )}

      <Modal
        open={adultWarningOpen}
        onClose={() => setAdultWarningOpen(false)}
        title="Adult Mode Warning"
      >
        <div className="space-y-4 text-sm">
          <div
            className="flex items-start gap-3 rounded-xl border p-3.5"
            style={{
              borderColor: 'rgba(228, 93, 77, 0.45)',
              backgroundColor: 'var(--farkle-bg)',
              color: 'var(--farkle)',
            }}
          >
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <p className="font-semibold leading-relaxed">
              Warning: This may offend small children or weak adults.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              autoFocus
              onClick={() => setAdultWarningOpen(false)}
              className="touch-btn rounded-xl border px-4 py-3 font-semibold transition active:scale-[0.98]"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--surface-elevated)',
                color: 'var(--text-primary)',
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                updatePrefs({ adultMode: true });
                preloadAdultSounds().catch(() => {});
                setAdultWarningOpen(false);
              }}
              className="touch-btn rounded-xl px-4 py-3 font-bold transition active:scale-[0.98]"
              style={{
                backgroundColor: 'var(--farkle)',
                color: 'var(--farkle-ink)',
              }}
            >
              Enable
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        open={endConfirmOpen}
        onClose={() => setEndConfirmOpen(false)}
        title="End or Restart Game?"
      >
        <div className="space-y-4 text-sm">
          <p className="leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            This will end the current game in Round {activeGame?.round ?? 1}. Current scores
            won&apos;t be saved to completed game history.
          </p>
          <div className="space-y-2">
            <button
              type="button"
              autoFocus
              onClick={() => setEndConfirmOpen(false)}
              className="touch-btn flex w-full items-center justify-center rounded-xl border px-4 py-3 font-semibold transition active:scale-[0.98]"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--surface-elevated)',
                color: 'var(--text-primary)',
              }}
            >
              Keep Playing
            </button>
            <button
              type="button"
              onClick={handleRestartConfirmed}
              className="touch-btn flex w-full items-center justify-center rounded-xl px-4 py-3 font-bold transition active:scale-[0.98]"
              style={{
                backgroundColor: 'var(--accent-gold)',
                color: 'var(--accent-gold-ink)',
              }}
            >
              Restart Game (Same Players)
            </button>
            <button
              type="button"
              onClick={handleAbandonGame}
              className="touch-btn flex w-full items-center justify-center rounded-xl border px-4 py-3 font-bold transition active:scale-[0.98]"
              style={{
                borderColor: 'var(--farkle)',
                backgroundColor: 'var(--farkle-bg)',
                color: 'var(--farkle)',
              }}
            >
              End Game &amp; Quit to Main Menu
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}

export default App;
