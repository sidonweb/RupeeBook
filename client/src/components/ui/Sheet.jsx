import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import IconButton from './IconButton';
import { useLanguage } from '../../i18n/LanguageContext';

// Native <dialog> gives focus trapping, Esc to close and inert background for free.
// Bottom sheet on phones (thumb reach), centred dialog from md up.
export default function Sheet({ open, onClose, title, children, footer }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const { t } = useLanguage();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  function closeOnBackdrop(event) {
    if (event.target === dialogRef.current) onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={closeOnBackdrop}
      aria-labelledby={titleId}
      className="m-0 mt-auto max-h-[90dvh] w-full max-w-none rounded-t-xl bg-surface p-0 text-ink shadow-overlay md:m-auto md:max-w-lg md:rounded-xl"
    >
      {open && (
        <div className="flex max-h-[90dvh] flex-col">
          <div className="flex items-center justify-between gap-2 border-b border-line py-2 pr-2 pl-4">
            <h2 id={titleId} className="text-heading font-bold">{title}</h2>
            <IconButton icon={X} label={t.common.close} onClick={onClose} />
          </div>
          <div className="overflow-y-auto px-4 py-4">{children}</div>
          {footer && <div className="border-t border-line p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{footer}</div>}
        </div>
      )}
    </dialog>
  );
}
