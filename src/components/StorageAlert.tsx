export function StorageAlert({
  message,
  onReset,
}: {
  message: string;
  onReset?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-expense bg-expense-soft px-4 py-3 text-sm text-expense-ink"
    >
      <p>{message}</p>
      {onReset && (
        <button
          type="button"
          onClick={onReset}
          className="min-h-10 rounded-lg border border-expense px-3 font-semibold"
        >
          Replace unreadable saved data
        </button>
      )}
    </div>
  );
}
