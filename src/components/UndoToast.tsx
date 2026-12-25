import { useEffect } from "react";

const VISIBLE_MS = 10_000;

/** Give it a `key` per message so the timer restarts. */
export function UndoToast({
  message,
  onUndo,
  onClose,
}: {
  message: string;
  onUndo: () => void;
  onClose: () => void;
}) {
  useEffect(() => {
    const timer = window.setTimeout(onClose, VISIBLE_MS);
    return () => window.clearTimeout(timer);
  }, [onClose]);

  return (
    <div
      role="status"
      className="fixed inset-x-4 bottom-24 z-20 mx-auto flex max-w-md items-center gap-2 rounded-xl bg-ink py-2 pr-2 pl-4 text-sm text-page shadow-lg lg:bottom-6"
    >
      <span className="min-w-0 flex-1 truncate">{message}</span>
      <button
        type="button"
        onClick={onUndo}
        className="min-h-11 rounded-lg px-3 font-medium hover:bg-page/15"
      >
        Undo
      </button>
      <button
        type="button"
        onClick={onClose}
        aria-label="Dismiss"
        className="min-h-11 rounded-lg px-3 hover:bg-page/15"
      >
        ✕
      </button>
    </div>
  );
}
