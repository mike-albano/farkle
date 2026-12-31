import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, Check } from 'lucide-react';
import { Modal } from './Modal';
import type { Player } from '../types';
import { formatScore } from '../rules';

interface ReorderPlayersModalProps {
  open: boolean;
  onClose: () => void;
  players: Player[];
  currentPlayerId: string | null;
  onSaveOrder: (orderedPlayerIds: string[]) => void;
}

export function ReorderPlayersModal({
  open,
  onClose,
  players,
  currentPlayerId,
  onSaveOrder,
}: ReorderPlayersModalProps) {
  const [draft, setDraft] = useState<Player[]>(players);

  useEffect(() => {
    if (open) {
      setDraft(players);
    }
  }, [open, players]);

  const movePlayer = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= draft.length) return;
    setDraft((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const reverseOrder = () => {
    setDraft((prev) => [...prev].reverse());
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Reorder Players"
      footer={
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onClose}
            className="touch-btn rounded-xl border px-4 py-2.5 text-sm font-semibold transition active:scale-[0.98]"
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
              onSaveOrder(draft.map((p) => p.id));
              onClose();
            }}
            className="touch-btn flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-bold transition active:scale-[0.98]"
            style={{
              backgroundColor: 'var(--accent-gold)',
              color: 'var(--accent-gold-ink)',
            }}
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            Save Order
          </button>
        </div>
      }
    >
      <div className="space-y-3 text-sm">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Match seating order around the table. Scores and the current turn stay with each
            player.
          </p>
          {draft.length >= 2 && (
            <button
              type="button"
              onClick={reverseOrder}
              className="touch-btn flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition active:scale-95"
              style={{
                borderColor: 'var(--border)',
                backgroundColor: 'var(--surface-muted)',
                color: 'var(--text-secondary)',
              }}
            >
              <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
              Reverse
            </button>
          )}
        </div>

        <ul className="space-y-2">
          {draft.map((player, idx) => {
            const isCurrent = player.id === currentPlayerId;
            return (
              <li
                key={player.id}
                className="flex items-center gap-2 rounded-xl border px-3 py-2.5"
                style={{
                  borderColor: isCurrent ? 'var(--accent-gold)' : 'var(--border)',
                  backgroundColor: isCurrent
                    ? 'var(--accent-gold-bg)'
                    : 'var(--surface-elevated)',
                }}
              >
                <span
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums"
                  style={{
                    backgroundColor: isCurrent ? 'var(--accent-gold)' : 'var(--surface-muted)',
                    color: isCurrent ? 'var(--accent-gold-ink)' : 'var(--text-secondary)',
                  }}
                >
                  {idx + 1}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate font-semibold">{player.name}</span>
                    {isCurrent && (
                      <span
                        className="shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                        style={{
                          backgroundColor: 'var(--accent-gold)',
                          color: 'var(--accent-gold-ink)',
                        }}
                      >
                        Turn
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    {formatScore(player.score)} pts
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => movePlayer(idx, -1)}
                    disabled={idx === 0}
                    aria-label={`Move ${player.name} up`}
                    className="touch-btn flex h-9 w-9 items-center justify-center rounded-lg border transition active:scale-95 disabled:opacity-30"
                    style={{
                      borderColor: 'var(--border)',
                      backgroundColor: 'var(--surface)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <ArrowUp className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => movePlayer(idx, 1)}
                    disabled={idx === draft.length - 1}
                    aria-label={`Move ${player.name} down`}
                    className="touch-btn flex h-9 w-9 items-center justify-center rounded-lg border transition active:scale-95 disabled:opacity-30"
                    style={{
                      borderColor: 'var(--border)',
                      backgroundColor: 'var(--surface)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <ArrowDown className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </Modal>
  );
}
