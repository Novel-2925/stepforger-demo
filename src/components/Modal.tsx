import React, { useEffect, useId } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { XIcon } from 'lucide-react';
import { useGame } from '../contexts/GameContext';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  headerColor?: string;
  maxWidth?: string;
}

export function Modal({ open, onClose, title, children, headerColor = '#335fff', maxWidth = 'max-w-md' }: ModalProps) {
  const titleId = useId();
  const { t } = useGame();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open &&
      <motion.div
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}>
        
          <div className="absolute inset-0 bg-ink/60" onClick={onClose} aria-hidden />
          <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className={`relative max-h-[90vh] w-full ${maxWidth} overflow-y-auto rounded-2xl border-[3px] border-ink bg-white shadow-block-lg`}
          initial={{ opacity: 0, scale: 0.96, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 8 }}
          transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}>
          
            <div className="flex items-center justify-between border-b-[3px] border-ink px-5 py-3" style={{ background: headerColor }}>
              <h2 id={titleId} className="font-display text-xl font-semibold text-white">
                {title}
              </h2>
              <button
              type="button"
              onClick={onClose}
              aria-label={t('close')}
              className="flex h-9 w-9 items-center justify-center rounded-lg border-[3px] border-ink bg-white text-ink transition-transform duration-100 ease-out active:translate-y-[2px]">
              
                <XIcon className="h-5 w-5" strokeWidth={3} />
              </button>
            </div>
            <div className="p-5">{children}</div>
          </motion.div>
        </motion.div>
      }
    </AnimatePresence>);

}