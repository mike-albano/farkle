import { Modal } from './Modal';
import { DieFace } from './DieFace';
import type { GameSettings } from '../types';
import { formatScore } from '../rules';

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
  settings: GameSettings;
}

export function RulesModal({ open, onClose, settings }: RulesModalProps) {
  return (
    <Modal open={open} onClose={onClose} title="Farkle Rules & Scoring">
      <div className="space-y-4 text-sm">
        <div
          className="rounded-xl border p-3"
          style={{
            borderColor: 'var(--border-strong)',
            backgroundColor: 'var(--accent-gold-bg)',
          }}
        >
          <p className="leading-relaxed" style={{ color: 'var(--text-primary)' }}>
            <strong>Key rule:</strong> Multiple rolls cannot be added together. For example,
            setting aside one <strong>5</strong> (50 pts) on roll 1 and two <strong>5s</strong>{' '}
            (100 pts) on roll 2 gives <strong>150 pts</strong> — not three 5s (500 pts).
          </p>
          <p className="mt-1.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
            Some scoring dice must be removed after every roll.
          </p>
        </div>

        {/* Singles */}
        <section>
          <h3
            className="mb-2 text-xs font-semibold uppercase tracking-wider"
            style={{ color: 'var(--accent-gold)' }}
          >
            Singles
          </h3>
          <div className="grid grid-cols-2 gap-2">
            <div
              className="flex items-center justify-between rounded-xl border px-3 py-2.5"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-elevated)' }}
            >
              <span className="flex items-center gap-2 font-medium">
                <DieFace value={5} size={24} />
                Five
              </span>
              <span className="tabular-nums font-semibold" style={{ color: 'var(--accent-gold)' }}>
                50
              </span>
            </div>
            <div
              className="flex items-center justify-between rounded-xl border px-3 py-2.5"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-elevated)' }}
            >
              <span className="flex items-center gap-2 font-medium">
                <DieFace value={1} size={24} />
                One
              </span>
              <span className="tabular-nums font-semibold" style={{ color: 'var(--accent-gold)' }}>
                100
              </span>
            </div>
          </div>
        </section>

        {/* Three of a kind */}
        <section>
          <h3
            className="mb-2 text-xs font-semibold uppercase tracking-wider"
            style={{ color: 'var(--accent-gold)' }}
          >
            Three of a Kind
          </h3>
          <div className="grid grid-cols-2 gap-2">
            {[1, 2, 3, 4, 5, 6].map((face) => {
              const pts = face === 1 ? settings.threeOnesValue : face * 100;
              return (
                <div
                  key={face}
                  className="flex items-center justify-between rounded-xl border px-2.5 py-2"
                  style={{
                    borderColor: 'var(--border)',
                    backgroundColor: 'var(--surface-elevated)',
                  }}
                >
                  <span className="flex items-center gap-0.5">
                    <DieFace value={face} size={18} />
                    <DieFace value={face} size={18} />
                    <DieFace value={face} size={18} />
                  </span>
                  <span
                    className="tabular-nums font-semibold"
                    style={{ color: 'var(--accent-gold)' }}
                  >
                    {formatScore(pts)}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Big combos */}
        <section>
          <h3
            className="mb-2 text-xs font-semibold uppercase tracking-wider"
            style={{ color: 'var(--accent-gold)' }}
          >
            Special Combinations
          </h3>
          <div
            className="divide-y rounded-xl border"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-elevated)' }}
          >
            {[
              ['4 of any number', '1,000 pts'],
              ['5 of any number', '2,000 pts'],
              ['6 of any number', '3,000 pts'],
              ['1–6 Straight', '1,500 pts'],
              ['Three pairs', '1,500 pts'],
              ['Four of any number with a pair', '1,500 pts'],
              ['Two triplets', '2,500 pts'],
            ].map(([label, pts]) => (
              <div
                key={label}
                className="flex items-center justify-between gap-3 px-3 py-2.5"
                style={{ borderColor: 'var(--border)' }}
              >
                <span>{label}</span>
                <span
                  className="tabular-nums shrink-0 font-semibold"
                  style={{ color: 'var(--accent-gold)' }}
                >
                  {pts}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Current house rules */}
        <section>
          <h3
            className="mb-2 text-xs font-semibold uppercase tracking-wider"
            style={{ color: 'var(--accent-gold)' }}
          >
            This Game&apos;s House Rules
          </h3>
          <ul className="space-y-1.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
            <li>
              • Get on the board:{' '}
              <strong style={{ color: 'var(--text-primary)' }}>
                {settings.openingScore > 0 ? `${formatScore(settings.openingScore)} pts` : 'None'}
              </strong>
            </li>
            <li>
              • Winning score:{' '}
              <strong style={{ color: 'var(--text-primary)' }}>
                {formatScore(settings.targetScore)} pts
              </strong>
            </li>
            <li>
              • Final round:{' '}
              <strong style={{ color: 'var(--text-primary)' }}>
                {settings.finalRoundEnabled ? 'Enabled (everyone gets 1 last turn)' : 'Off'}
              </strong>
            </li>
            <li>
              • Three 1s:{' '}
              <strong style={{ color: 'var(--text-primary)' }}>
                {formatScore(settings.threeOnesValue)} pts
              </strong>
            </li>
            <li>
              • 3 Farkles in a row:{' '}
              <strong style={{ color: 'var(--text-primary)' }}>
                {settings.threeFarklesPenalty
                  ? `−${formatScore(settings.threeFarklesPenaltyAmount)} pts`
                  : 'No penalty'}
              </strong>
            </li>
          </ul>
        </section>
      </div>
    </Modal>
  );
}
