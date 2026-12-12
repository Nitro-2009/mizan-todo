import { useEffect } from 'react';
import { Undo2 } from 'lucide-react';

/** Pastda chiqadigan qisqa xabar (ixtiyoriy "Qaytarish" tugmasi bilan) */
export default function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(onClose, toast.action ? 6000 : 3500);
    return () => clearTimeout(id);
  }, [toast, onClose]);

  if (!toast) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 z-[55] flex justify-center px-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] lg:bottom-6">
      <div
        role="status"
        className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-emerald-500/40 bg-slate-900/95 px-4 py-2.5 text-xs font-semibold text-emerald-200 shadow-2xl backdrop-blur-md"
      >
        <span>{toast.message}</span>
        {toast.action && (
          <button
            onClick={() => {
              toast.action.onClick();
              onClose();
            }}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-2.5 py-1 text-[11px] font-bold text-slate-950 cursor-pointer"
          >
            <Undo2 className="h-3.5 w-3.5" />
            {toast.action.label}
          </button>
        )}
      </div>
    </div>
  );
}
