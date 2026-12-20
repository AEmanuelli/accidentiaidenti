interface ToastProps {
  message: string | null;
}

export function Toast({ message }: ToastProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`no-print pointer-events-none fixed bottom-5 right-5 z-50 max-w-[calc(100vw-2.5rem)] rounded-xl bg-ink px-4 py-2.5 text-sm font-medium text-paper shadow-lg transition-all duration-200 ${
        message ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
      }`}
    >
      {message}
    </div>
  );
}
