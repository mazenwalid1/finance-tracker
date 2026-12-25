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
      className="fixed inset-x-4 bottom-4 z-10 mx-auto flex max-w-md items-center gap-2 rounded-xl bg-[#14201B] py-2 pr-2 pl-4 text-sm text-white shadow-lg"
    >
      <span className="min-w-0 flex-1 truncate">{message}</span>
      <button
        type="button"
        onClick={onUndo}
        className="min-h-10 rounded-lg px-3 font-semibold hover:bg-white/10"
      >
        Undo
      </button>
      <button
        type="button"
        onClick={onClose}
        aria-label="Dismiss"
        className="min-h-10 rounded-lg px-3 hover:bg-white/10"
      >
        ✕
      </button>
    </div>
  );
}
