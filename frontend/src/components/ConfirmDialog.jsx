import { useEffect, useRef } from 'react';

/** Asks before something that cannot be undone. Escape or "keep" closes it. */
export default function ConfirmDialog({ title, children, confirmLabel, keepLabel, isBusy = false, onConfirm, onClose }) {
    const dialog = useRef(null);
    useEffect(() => { dialog.current.showModal(); }, []);

    return (
        <dialog
            ref={dialog}
            onClose={onClose}
            aria-labelledby="confirm-title"
            className="w-[calc(100%-2rem)] max-w-md rounded-xl p-6 text-slate-800 shadow-xl backdrop:bg-slate-950/60"
        >
            <h2 id="confirm-title" className="text-lg font-semibold text-slate-900">{title}</h2>
            <div className="mt-2 text-slate-600">{children}</div>
            <div className="mt-6 flex flex-wrap justify-end gap-3">
                <button type="button" onClick={() => dialog.current.close()} className="btn-secondary">{keepLabel}</button>
                <button type="button" onClick={onConfirm} disabled={isBusy} className="btn-primary">{confirmLabel}</button>
            </div>
        </dialog>
    );
}
