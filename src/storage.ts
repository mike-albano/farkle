import type {
  ActiveGame,
  AppPreferences,
  CompletedGame,
  LifetimePlayerStats,
} from './types';

const KEYS = {
  activeGame: 'farkle-active-game-v1',
  history: 'farkle-history-v1',
  roster: 'farkle-roster-v1',
  prefs: 'farkle-prefs-v1',
  theme: 'farkle-theme',
} as const;

export const DEFAULT_PREFS: AppPreferences = {
  theme: 'dark',
  soundEnabled: true,
  hapticsEnabled: true,
  wakeLockEnabled: true,
  adultMode: false,
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): void {
  try {
    if (value === null || value === undefined) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function loadActiveGame(): ActiveGame | null {
  return safeRead<ActiveGame | null>(KEYS.activeGame, null);
}

export function saveActiveGame(game: ActiveGame | null): void {
  safeWrite(KEYS.activeGame, game);
}

export function loadHistory(): CompletedGame[] {
  return safeRead<CompletedGame[]>(KEYS.history, []);
}

export function saveHistory(history: CompletedGame[]): void {
  safeWrite(KEYS.history, history);
}

export function loadRoster(): string[] {
  return safeRead<string[]>(KEYS.roster, []);
}

export function saveRoster(names: string[]): void {
  const unique = Array.from(
    new Set(names.map((n) => n.trim()).filter((n) => n.length > 0))
  ).slice(0, 24);
  safeWrite(KEYS.roster, unique);
}

export function loadPreferences(): AppPreferences {
  const stored = safeRead<Partial<AppPreferences>>(KEYS.prefs, {});
  let theme = stored.theme ?? DEFAULT_PREFS.theme;
  try {
    const rawTheme = localStorage.getItem(KEYS.theme);
    if (rawTheme === 'dark' || rawTheme === 'light') {
      theme = rawTheme;
    } else if (rawTheme === null && stored.theme === 'system') {
      theme = 'system';
    }
  } catch {
    // ignore
  }
  return {
    theme,
    soundEnabled: stored.soundEnabled ?? DEFAULT_PREFS.soundEnabled,
    hapticsEnabled: stored.hapticsEnabled ?? DEFAULT_PREFS.hapticsEnabled,
    wakeLockEnabled: stored.wakeLockEnabled ?? DEFAULT_PREFS.wakeLockEnabled,
    adultMode: stored.adultMode ?? DEFAULT_PREFS.adultMode,
  };
}

export function savePreferences(prefs: AppPreferences): void {
  safeWrite(KEYS.prefs, prefs);
  try {
    if (prefs.theme === 'system') {
      localStorage.removeItem(KEYS.theme);
    } else {
      localStorage.setItem(KEYS.theme, prefs.theme);
    }
  } catch {
    // ignore
  }
}

export function computeLifetimeStats(history: CompletedGame[]): LifetimePlayerStats[] {
  const map = new Map<string, LifetimePlayerStats>();

  for (const game of history) {
    for (const p of game.players) {
      const key = p.name.trim().toLowerCase();
      if (!key) continue;
      let stats = map.get(key);
      if (!stats) {
        stats = {
          name: p.name.trim(),
          gamesPlayed: 0,
          wins: 0,
          highGame: 0,
          highTurn: 0,
          totalScore: 0,
          totalTurns: 0,
          bankedTurns: 0,
          totalFarkles: 0,
        };
        map.set(key, stats);
      }
      stats.name = p.name.trim();
      stats.gamesPlayed += 1;
      if (p.isWinner) stats.wins += 1;
      if (p.score > stats.highGame) stats.highGame = p.score;
      if (p.highestTurn > stats.highTurn) stats.highTurn = p.highestTurn;
      stats.totalScore += p.score;
      stats.totalTurns += p.turnsPlayed;
      stats.bankedTurns += p.bankedTurns;
      stats.totalFarkles += p.totalFarkles;
    }
  }

  return Array.from(map.values()).sort((a, b) => {
    if (b.wins !== a.wins) return b.wins - a.wins;
    if (b.highGame !== a.highGame) return b.highGame - a.highGame;
    return b.gamesPlayed - a.gamesPlayed;
  });
}
