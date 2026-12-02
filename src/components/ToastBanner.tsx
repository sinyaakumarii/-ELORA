import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, X } from 'lucide-react';
import { useCart } from '../context/CartContext';

export function ToastBanner() {
  const { toastMessage, clearToast } = useCart();

  return (
    <div className="fixed bottom-6 right-6 z-50 pointer-events-none max-w-sm w-full px-4 sm:px-0">
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto bg-[#1C1614] text-[#F8F4EC] border border-[#C5A46D]/60 px-4 py-3.5 flex items-center justify-between gap-3 shadow-lg"
          >
            <div className="flex items-center gap-3 min-w-0">
              <CheckCircle2 className="w-4 h-4 text-[#C5A46D] shrink-0" />
              <p className="text-xs leading-snug text-[#F8F4EC]">{toastMessage}</p>
            </div>
            <button
              type="button"
              onClick={clearToast}
              aria-label="Close notification"
              className="p-1 text-[#F8F4EC]/60 hover:text-[#F8F4EC] cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
