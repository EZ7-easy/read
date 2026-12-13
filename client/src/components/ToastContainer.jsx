import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';

export default function ToastContainer() {
  const { toasts, dismissToast } = useApp();

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="fixed top-16 right-4 z-[100] flex flex-col gap-2 w-full max-w-xs pointer-events-none px-4 sm:px-0"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const Icon =
            toast.type === 'error'
              ? AlertCircle
              : toast.type === 'success'
              ? CheckCircle2
              : Info;
          const iconColor =
            toast.type === 'error'
              ? 'text-red-500'
              : toast.type === 'success'
              ? 'text-emerald-500'
              : 'text-theme-accent';

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.96 }}
              transition={{ duration: 0.15 }}
              role="status"
              className="pointer-events-auto flex items-start gap-2.5 rounded-lg border border-theme-border bg-theme-elevated px-3.5 py-2.5 text-sm text-theme-text shadow-lg"
            >
              <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${iconColor}`} />
              <span className="flex-1 leading-snug">{toast.message}</span>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="text-theme-muted hover:text-theme-text rounded p-0.5 focus:outline-none focus:ring-2 focus:ring-theme-accent"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
