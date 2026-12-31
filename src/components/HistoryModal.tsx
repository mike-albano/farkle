import { useState } from 'react';
import { Pencil, Trash2, Check, X, RotateCcw } from 'lucide-react';
import { Modal } from './Modal';
import type { TurnEntry } from '../types';
import { formatScore } from '../rules';

interface HistoryModalProps {
  open: boolean;
  onClose: () => void;
  turns: TurnEntry[];
  onUndoLast: () => void;
  onEditTurn: (turnId: string, newType: 'bank' | 'farkle', newPoints: number) => void;
  onDeleteTurn: (turnId: string) => void;
}

export function HistoryModal({
  open,
  onClose,
  turns,
  onUndoLast,
  onEditTurn,
  onDeleteTurn,
}: HistoryModalProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editPoints, setEditPoints] = useState('');
  const [editType, setEditType] = useState<'bank' | 'farkle'>('bank');

  const startEdit = (turn: TurnEntry) => {
    setEditingId(turn.id);
    setEditType(turn.type === 'farkle' ? 'farkle' : 'bank');
    setEditPoints(turn.type === 'farkle' ? '0' : String(Math.max(0, turn.points)));
  };

  const commitEdit = (turnId: string) => {
    const parsed = parseInt(editPoints, 10);
    if (editType === 'farkle') {
      onEditTurn(turnId, 'farkle', 0);
    } else if (!Number.isNaN(parsed) && parsed >= 0) {
      onEditTurn(turnId, 'bank', parsed);
    }
    setEditingId(null);
  };

  const reversed = [...turns].reverse();

  return (
    <Modal
      open={open}
      onClose={() => {
        setEditingId(null);
        onClose();
      }}
      title={`Turn History (${turns.length})`}
      footer={
        turns.length > 0 ? (
          <button
            type="button"
            onClick={onUndoLast}
            className="touch-btn flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition active:scale-[0.98]"
            style={{
              borderColor: 'var(--border-strong)',
              backgroundColor: 'var(--surface-elevated)',
              color: 'var(--text-primary)',
            }}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Undo Last Turn
          </button>
        ) : undefined
      }
    >
      {reversed.length === 0 ? (
        <p className="py-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
          No turns recorded yet.
        </p>
      ) : (
        <ul className="space-y-2">
          {reversed.map((turn) => {
            const isEditing = editingId === turn.id;
            const isPenalty = turn.type === 'penalty';
            const isFarkle = turn.type === 'farkle';

            return (
              <li
                key={turn.id}
                className="rounded-xl border p-3"
                style={{
                  borderColor: 'var(--border)',
                  backgroundColor: 'var(--surface-elevated)',
                }}
              >
                {isEditing ? (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-xs font-medium">
                      <span>
                        R{turn.round} · {turn.playerName}
                      </span>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => setEditType('bank')}
                          className="rounded-lg border px-2.5 py-1 text-xs font-semibold"
                          style={{
                            borderColor: editType === 'bank' ? 'var(--bank)' : 'var(--border)',
                            backgroundColor:
                              editType === 'bank' ? 'var(--bank)' : 'var(--surface-muted)',
                            color: editType === 'bank' ? 'var(--bank-ink)' : 'var(--text-secondary)',
                          }}
                        >
                          Bank
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditType('farkle');
                            setEditPoints('0');
                          }}
                          className="rounded-lg border px-2.5 py-1 text-xs font-semibold"
                          style={{
                            borderColor: editType === 'farkle' ? 'var(--farkle)' : 'var(--border)',
                            backgroundColor:
                              editType === 'farkle' ? 'var(--farkle)' : 'var(--surface-muted)',
                            color:
                              editType === 'farkle' ? 'var(--farkle-ink)' : 'var(--text-secondary)',
                          }}
                        >
                          Farkle
                        </button>
                      </div>
                    </div>

                    {editType === 'bank' && (
                      <input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        step={50}
                        value={editPoints}
                        onChange={(e) => setEditPoints(e.target.value)}
                        className="w-full rounded-lg border px-3 py-2 text-base font-semibold tabular-nums focus:outline-none"
                        style={{
                          borderColor: 'var(--border-strong)',
                          backgroundColor: 'var(--surface-muted)',
                          color: 'var(--text-primary)',
                        }}
                        aria-label="Turn score"
                      />
                    )}

                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="touch-btn flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold"
                        style={{
                          borderColor: 'var(--border)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => commitEdit(turn.id)}
                        className="touch-btn flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold"
                        style={{
                          backgroundColor: 'var(--accent-gold)',
                          color: 'var(--accent-gold-ink)',
                        }}
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="rounded px-1.5 py-0.5 text-[11px] font-semibold tabular-nums"
                          style={{
                            backgroundColor: 'var(--surface-muted)',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          R{turn.round}
                        </span>
                        <span className="truncate font-semibold">{turn.playerName}</span>
                      </div>
                      {turn.combos.length > 0 && (
                        <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                          {turn.combos.map((c) => c.label).join(' · ')}
                        </p>
                      )}
                      {isPenalty && (
                        <p className="mt-1 text-xs" style={{ color: 'var(--farkle)' }}>
                          3 Farkles in a row penalty
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <span
                        className="tabular-nums text-sm font-bold"
                        style={{
                          color: isPenalty
                            ? 'var(--farkle)'
                            : isFarkle
                              ? 'var(--farkle)'
                              : 'var(--bank)',
                        }}
                      >
                        {isFarkle
                          ? 'FARKLE'
                          : turn.points > 0
                            ? `+${formatScore(turn.points)}`
                            : formatScore(turn.points)}
                      </span>
                      {!isPenalty && (
                        <>
                          <button
                            type="button"
                            onClick={() => startEdit(turn)}
                            aria-label={`Edit ${turn.playerName}'s turn`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border transition active:scale-95"
                            style={{
                              borderColor: 'var(--border)',
                              color: 'var(--text-secondary)',
                            }}
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteTurn(turn.id)}
                            aria-label={`Delete ${turn.playerName}'s turn`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border transition active:scale-95"
                            style={{
                              borderColor: 'var(--border)',
                              color: 'var(--farkle)',
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Modal>
  );
}
