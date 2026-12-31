import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  lightDismiss?: boolean;
}

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  lightDismiss = true,
}: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };

    dialog.addEventListener('close', handleClose);

    // Safari fallback for closedby="any"
    let cleanupFallback: (() => void) | undefined;
    if (lightDismiss && !('closedBy' in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (e: PointerEvent) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      const onDown = (e: PointerEvent) => {
        pressedOutside = isOutside(e);
      };
      const onUp = (e: PointerEvent) => {
        if (pressedOutside && isOutside(e)) {
          dialog.close();
        }
        pressedOutside = false;
      };
      dialog.addEventListener('pointerdown', onDown);
      dialog.addEventListener('pointerup', onUp);
      cleanupFallback = () => {
        dialog.removeEventListener('pointerdown', onDown);
        dialog.removeEventListener('pointerup', onUp);
      };
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      cleanupFallback?.();
    };
  }, [lightDismiss, onClose]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      {...({ closedby: lightDismiss ? 'any' : 'closerequest' } as Record<string, string>)}
    >
      <div
        className="flex items-center justify-between gap-3 border-b px-4 py-3.5"
        style={{ borderColor: 'var(--border)' }}
      >
        <h2 id={titleId} className="font-display text-lg font-semibold tracking-tight">
          {title}
        </h2>
        <button
          type="button"
          onClick={() => ref.current?.close()}
          aria-label="Close"
          className="touch-btn flex h-9 w-9 items-center justify-center rounded-full border transition active:scale-95"
          style={{
            borderColor: 'var(--border)',
            backgroundColor: 'var(--surface-muted)',
            color: 'var(--text-secondary)',
          }}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <div className="dialog-scroll flex-1 px-4 py-4">{children}</div>
      {footer ? (
        <div
          className="border-t px-4 py-3 pb-safe"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-muted)' }}
        >
          {footer}
        </div>
      ) : null}
    </dialog>
  );
}
