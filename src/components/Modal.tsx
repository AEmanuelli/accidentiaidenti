import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  eyebrow?: string;
  maxWidth?: 'md' | 'xl' | '2xl';
  children: React.ReactNode;
}

export function Modal({
  open,
  onClose,
  title,
  eyebrow,
  maxWidth = 'xl',
  children,
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const widthClass =
    maxWidth === 'md'
      ? 'max-w-md'
      : maxWidth === '2xl'
      ? 'max-w-3xl'
      : 'max-w-2xl';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Finesta'}
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#262821]/50 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`relative max-h-[90vh] w-full ${widthClass} overflow-auto rounded-2xl border border-line bg-paper p-6 shadow-2xl md:p-7`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Chiude"
          className="absolute right-4 top-4 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-sage-soft text-sage-dark transition-colors hover:bg-sage/20"
        >
          <X className="h-4 w-4" />
        </button>

        {(eyebrow || title) && (
          <div className="mb-4 pr-10">
            {eyebrow && (
              <p className="mb-1 text-xs font-medium tracking-wide text-sage">
                {eyebrow}
              </p>
            )}
            {title && (
              <h3 className="font-display text-3xl font-medium italic leading-tight text-ink">
                {title}
              </h3>
            )}
          </div>
        )}

        {children}
      </div>
    </div>
  );
}

interface ConfirmModalProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Va buò',
  cancelLabel = 'Lassa perdere',
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  return (
    <Modal open={open} onClose={onCancel} title={title} maxWidth="md">
      <p className="whitespace-pre-line text-sm leading-relaxed text-muted">
        {message}
      </p>
      <div className="mt-6 flex flex-wrap justify-end gap-2.5">
        <button
          type="button"
          onClick={onCancel}
          className="cursor-pointer whitespace-nowrap rounded-lg border border-line bg-transparent px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-linen"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className={`cursor-pointer whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition-opacity hover:opacity-90 ${
            destructive
              ? 'bg-danger text-white'
              : 'bg-sage text-white'
          }`}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

interface TextPromptModalProps {
  open: boolean;
  title: string;
  label: string;
  initialValue?: string;
  placeholder?: string;
  submitLabel?: string;
  onSubmit: (value: string) => void;
  onCancel: () => void;
}

export function TextPromptModal({
  open,
  title,
  label,
  initialValue = '',
  placeholder = '',
  submitLabel = 'Va buò',
  onSubmit,
  onCancel,
}: TextPromptModalProps) {
  const [value, setValue] = useState(initialValue);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setValue(initialValue);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open, initialValue]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) return;
    onSubmit(trimmed);
  };

  return (
    <Modal open={open} onClose={onCancel} title={title} maxWidth="md">
      <form onSubmit={handleSubmit}>
        <label className="mb-1.5 block text-xs font-semibold text-muted">
          {label}
        </label>
        <input
          ref={inputRef}
          type="text"
          value={value}
          placeholder={placeholder}
          onChange={(e) => setValue(e.target.value)}
          className="w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition-colors focus:border-sage"
        />
        <div className="mt-5 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="cursor-pointer whitespace-nowrap rounded-lg border border-line px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-linen"
          >
            Lassa perdere
          </button>
          <button
            type="submit"
            disabled={!value.trim()}
            className="cursor-pointer whitespace-nowrap rounded-lg bg-sage px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {submitLabel}
          </button>
        </div>
      </form>
    </Modal>
  );
}
