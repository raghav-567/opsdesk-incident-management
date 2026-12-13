import { useCallback, useMemo, useRef, useState } from 'react';
import { AlertOctagon, CheckCircle2, Info, X } from 'lucide-react';
import { ToastContext } from './toastContext.js';

const TONES = {
  success: { cls: 'border-emerald-500/30 text-emerald-100', icon: CheckCircle2, iconCls: 'text-emerald-300' },
  error: { cls: 'border-red-500/40 text-red-100', icon: AlertOctagon, iconCls: 'text-red-300' },
  info: { cls: 'border-line-strong text-fg', icon: Info, iconCls: 'text-accent' },
};

/** Renders transient notifications in the bottom-right corner; each lasts `duration` ms. */
export function ToastProvider({ children, duration = 4000 }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const show = useCallback(
    (message, tone = 'info') => {
      const id = nextId.current++;
      setToasts((list) => [...list, { id, message, tone }]);
      setTimeout(() => dismiss(id), duration);
      return id;
    },
    [dismiss, duration],
  );

  const api = useMemo(
    () => ({
      show,
      success: (m) => show(m, 'success'),
      error: (m) => show(m, 'error'),
      dismiss,
    }),
    [show, dismiss],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-80 flex-col gap-2"
      >
        {toasts.map((t) => {
          const tone = TONES[t.tone] ?? TONES.info;
          const Icon = tone.icon;
          return (
            <div
              key={t.id}
              role={t.tone === 'error' ? 'alert' : 'status'}
              className={`pointer-events-auto flex items-start gap-3 rounded-lg border bg-panel px-4 py-3 text-sm shadow-xl shadow-black/40 ${tone.cls}`}
            >
              <Icon aria-hidden="true" className={`mt-0.5 size-4 shrink-0 ${tone.iconCls}`} />
              <span className="min-w-0 flex-1">{t.message}</span>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label="Dismiss notification"
                className="rounded text-current opacity-60 hover:opacity-100"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
