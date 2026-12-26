import { X } from "lucide-react";
import { useId, useLayoutEffect, useRef, type ReactNode } from "react";

/** A dialog that slides up on phones and is centered on larger screens. */
export function Sheet({
  title,
  onClose,
  children,
}: {
  title: ReactNode;
  onClose: () => void;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();

  // showModal() keeps focus inside and gives it back when the dialog closes.
  // A layout effect closes it while it is still in the page.
  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={heading}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="mx-auto mt-auto mb-0 max-h-[94dvh] w-full max-w-lg animate-sheet overflow-y-auto rounded-t-3xl bg-surface text-ink backdrop:bg-black/50 sm:my-auto sm:rounded-3xl"
    >
      <div className="flex flex-col gap-5 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-8">
        <div className="flex items-center justify-between gap-3">
          <h2 id={heading} className="min-w-0 text-xl font-semibold break-words">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-mr-2 flex size-11 shrink-0 items-center justify-center rounded-xl text-muted hover:bg-sunk"
          >
            <X size={22} aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
