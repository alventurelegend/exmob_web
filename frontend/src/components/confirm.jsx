'use client'

import { useState } from 'react';
import { Modal } from '@/components/modal';

// Pengganti window.confirm: label tombol bisa jelas, aksi destruktif ditandai merah.
export function ConfirmDialog({
    open,
    title,
    message,
    confirmLabel = 'Hapus',
    cancelLabel = 'Batal',
    danger = true,
    busy = false,
    onConfirm,
    onCancel,
}) {
    if (!open) return null;

    return (
        <Modal isOpen onClose={onCancel} title={title} maxWidth="max-w-sm">
            <p className="m-0 mb-5 text-[12.5px] text-gray-600 leading-relaxed">{message}</p>
            <div className="flex gap-2.5">
                <button
                    type="button"
                    onClick={onConfirm}
                    disabled={busy}
                    className={`flex-1 h-10 rounded-xl text-white text-[12px] font-semibold transition-colors ${
                        busy
                            ? 'bg-gray-300 cursor-not-allowed'
                            : danger
                                ? 'bg-red-600 hover:bg-red-700 cursor-pointer'
                                : 'bg-blue-600 hover:bg-blue-700 cursor-pointer'
                    }`}
                >
                    {busy ? 'Memproses...' : confirmLabel}
                </button>
                <button
                    type="button"
                    onClick={onCancel}
                    className="px-4 h-10 rounded-xl bg-[#eff5f2] hover:bg-[#e5ece9] text-gray-700 text-[12px] font-semibold transition-colors cursor-pointer"
                >
                    {cancelLabel}
                </button>
            </div>
        </Modal>
    );
}

// Hook kecil: `ask({title, message})` mengembalikan Promise<boolean>.
export function useConfirm() {
    const [state, setState] = useState(null);

    const ask = (options) => new Promise(resolve => {
        setState({ ...options, resolve });
    });

    const close = (result) => {
        state?.resolve(result);
        setState(null);
    };

    const dialog = (
        <ConfirmDialog
            open={!!state}
            title={state?.title || 'Konfirmasi'}
            message={state?.message || ''}
            confirmLabel={state?.confirmLabel}
            danger={state?.danger !== false}
            onConfirm={() => close(true)}
            onCancel={() => close(false)}
        />
    );

    return { ask, dialog };
}
