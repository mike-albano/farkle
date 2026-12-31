import type { ActiveGame, GameSettings, Player, ScoringComboDef, TurnEntry } from './types';

export const DEFAULT_SETTINGS: GameSettings = {
  openingScore: 0,
  targetScore: 10000,
  finalRoundEnabled: true,
  threeFarklesPenalty: false,
  threeFarklesPenaltyAmount: 500,
  threeOnesValue: 300,
};

export function getScoringCombos(settings: Pick<GameSettings, 'threeOnesValue'>): ScoringComboDef[] {
  return [
    // Singles
    {
      id: 'one',
      label: 'Single 1',
      shortLabel: 'One (1)',
      points: 100,
      diceCount: 1,
      category: 'singles',
      diceFaces: [1],
    },
    {
      id: 'five',
      label: 'Single 5',
      shortLabel: 'Five (5)',
      points: 50,
      diceCount: 1,
      category: 'singles',
      diceFaces: [5],
    },
    // Triplets (exact match to uploaded rules card; three 1s configurable between 300 and 1,000)
    {
      id: 'three-1',
      label: 'Three 1s',
      shortLabel: '3× 1',
      points: settings.threeOnesValue,
      diceCount: 3,
      category: 'triplets',
      diceFaces: [1, 1, 1],
    },
    {
      id: 'three-2',
      label: 'Three 2s',
      shortLabel: '3× 2',
      points: 200,
      diceCount: 3,
      category: 'triplets',
      diceFaces: [2, 2, 2],
    },
    {
      id: 'three-3',
      label: 'Three 3s',
      shortLabel: '3× 3',
      points: 300,
      diceCount: 3,
      category: 'triplets',
      diceFaces: [3, 3, 3],
    },
    {
      id: 'three-4',
      label: 'Three 4s',
      shortLabel: '3× 4',
      points: 400,
      diceCount: 3,
      category: 'triplets',
      diceFaces: [4, 4, 4],
    },
    {
      id: 'three-5',
      label: 'Three 5s',
      shortLabel: '3× 5',
      points: 500,
      diceCount: 3,
      category: 'triplets',
      diceFaces: [5, 5, 5],
    },
    {
      id: 'three-6',
      label: 'Three 6s',
      shortLabel: '3× 6',
      points: 600,
      diceCount: 3,
      category: 'triplets',
      diceFaces: [6, 6, 6],
    },
    // Special / large combos
    {
      id: 'four-kind',
      label: '4 of any #',
      shortLabel: '4 of a Kind',
      points: 1000,
      diceCount: 4,
      category: 'combos',
    },
    {
      id: 'five-kind',
      label: '5 of any #',
      shortLabel: '5 of a Kind',
      points: 2000,
      diceCount: 5,
      category: 'combos',
    },
    {
      id: 'six-kind',
      label: '6 of any #',
      shortLabel: '6 of a Kind',
      points: 3000,
      diceCount: 6,
      category: 'combos',
    },
    {
      id: 'straight',
      label: '1–6 Straight',
      shortLabel: 'Straight',
      points: 1500,
      diceCount: 6,
      category: 'combos',
      diceFaces: [1, 2, 3, 4, 5, 6],
    },
    {
      id: 'three-pairs',
      label: 'Three pairs',
      shortLabel: '3 Pairs',
      points: 1500,
      diceCount: 6,
      category: 'combos',
    },
    {
      id: 'four-plus-pair',
      label: '4 of a # + Pair',
      shortLabel: '4 + Pair',
      points: 1500,
      diceCount: 6,
      category: 'combos',
    },
    {
      id: 'two-triplets',
      label: 'Two triplets',
      shortLabel: '2 Triplets',
      points: 2500,
      diceCount: 6,
      category: 'combos',
    },
  ];
}

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function recalculatePlayersFromTurns(
  basePlayers: Array<{ id: string; name: string }>,
  turns: TurnEntry[],
  settings: GameSettings
): Player[] {
  const map = new Map<string, Player>();
  for (const bp of basePlayers) {
    map.set(bp.id, {
      id: bp.id,
      name: bp.name,
      score: 0,
      isOnBoard: settings.openingScore <= 0,
      consecutiveFarkles: 0,
      totalFarkles: 0,
      highestTurn: 0,
      turnsPlayed: 0,
      bankedTurns: 0,
    });
  }

  for (const turn of turns) {
    const p = map.get(turn.playerId);
    if (!p) continue;
    p.score = Math.max(0, p.score + turn.points);
    if (turn.type === 'bank') {
      p.turnsPlayed += 1;
      p.bankedTurns += 1;
      p.consecutiveFarkles = 0;
      if (turn.points >= settings.openingScore) {
        p.isOnBoard = true;
      }
      if (turn.points > p.highestTurn) {
        p.highestTurn = turn.points;
      }
    } else if (turn.type === 'farkle') {
      p.turnsPlayed += 1;
      p.totalFarkles += 1;
      p.consecutiveFarkles += 1;
    } else if (turn.type === 'penalty') {
      // Penalty resets streak after applying
      p.consecutiveFarkles = 0;
    }
  }

  return basePlayers.map((bp) => map.get(bp.id)!);
}

export function computeWinnerIds(players: Player[]): string[] {
  if (players.length === 0) return [];
  const maxScore = Math.max(...players.map((p) => p.score));
  return players.filter((p) => p.score === maxScore).map((p) => p.id);
}

export function createNewGame(playerNames: string[], settings: GameSettings): ActiveGame {
  const now = Date.now();
  const players: Player[] = playerNames.map((name) => ({
    id: createId(),
    name: name.trim(),
    score: 0,
    isOnBoard: settings.openingScore <= 0,
    consecutiveFarkles: 0,
    totalFarkles: 0,
    highestTurn: 0,
    turnsPlayed: 0,
    bankedTurns: 0,
  }));

  return {
    id: createId(),
    createdAt: now,
    updatedAt: now,
    settings: { ...settings },
    players,
    currentPlayerIndex: 0,
    round: 1,
    finalRoundTriggeredBy: null,
    finalRoundStarterIndex: null,
    turns: [],
    pendingCombos: [],
    isComplete: false,
    winnerIds: [],
  };
}

export function formatScore(value: number): string {
  return value.toLocaleString('en-US');
}
