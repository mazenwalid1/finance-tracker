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
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D97745] bg-[#FFF7F2] px-4 py-3 text-sm text-[#7A3F20]"
    >
      <p>{message}</p>
      {onReset && (
        <button
          type="button"
          onClick={onReset}
          className="min-h-10 rounded-lg border border-[#D97745] px-3 font-semibold"
        >
          Replace unreadable saved data
        </button>
      )}
    </div>
  );
}
