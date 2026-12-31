export type ThemeMode = 'dark' | 'light' | 'system';

export interface GameSettings {
  openingScore: number; // 0 disables the minimum to get on board
  targetScore: number;
  finalRoundEnabled: boolean;
  threeFarklesPenalty: boolean;
  threeFarklesPenaltyAmount: number;
  threeOnesValue: 300 | 1000;
}

export interface ScoringComboDef {
  id: string;
  label: string;
  shortLabel: string;
  points: number;
  diceCount: number;
  category: 'singles' | 'triplets' | 'combos';
  diceFaces?: number[];
  description?: string;
}

export interface TurnComboItem {
  id: string;
  comboId: string | 'manual';
  label: string;
  points: number;
  diceCount: number;
}

export interface Player {
  id: string;
  name: string;
  score: number;
  isOnBoard: boolean;
  consecutiveFarkles: number;
  totalFarkles: number;
  highestTurn: number;
  turnsPlayed: number;
  bankedTurns: number;
}

export interface TurnEntry {
  id: string;
  round: number;
  playerId: string;
  playerName: string;
  type: 'bank' | 'farkle' | 'penalty';
  points: number; // negative for penalty, 0 for farkle, positive for bank
  combos: TurnComboItem[];
  scoreBefore: number;
  scoreAfter: number;
  timestamp: number;
}

export interface ActiveGame {
  id: string;
  createdAt: number;
  updatedAt: number;
  settings: GameSettings;
  players: Player[];
  currentPlayerIndex: number;
  round: number;
  finalRoundTriggeredBy: string | null;
  finalRoundStarterIndex: number | null;
  turns: TurnEntry[];
  pendingCombos: TurnComboItem[];
  isComplete: boolean;
  winnerIds: string[];
}

export interface CompletedGame {
  id: string;
  createdAt: number;
  completedAt: number;
  settings: GameSettings;
  players: Array<{
    id: string;
    name: string;
    score: number;
    totalFarkles: number;
    highestTurn: number;
    turnsPlayed: number;
    bankedTurns: number;
    isWinner: boolean;
  }>;
  rounds: number;
  turns: TurnEntry[];
}

export interface LifetimePlayerStats {
  name: string;
  gamesPlayed: number;
  wins: number;
  highGame: number;
  highTurn: number;
  totalScore: number;
  totalTurns: number;
  bankedTurns: number;
  totalFarkles: number;
}

export interface AppPreferences {
  theme: ThemeMode;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  wakeLockEnabled: boolean;
  adultMode: boolean;
}
