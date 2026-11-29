'use client'

import { useEffect, useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { Icon } from '@/components/icons';
import { notify } from '@/components/toast';

export function Modal({ isOpen, onClose, title, children, maxWidth = 'max-w-lg' }) {
    const panelRef = useRef(null);

    useEffect(() => {
        if (!isOpen) return;
        const onKey = (e) => {
            if (e.key === 'Escape') { onClose(); return; }
            if (e.key !== 'Tab' || !panelRef.current) return;
            // Trap Tab di dalam modal supaya fokus tidak lolos ke halaman di belakang.
            const focusable = panelRef.current.querySelectorAll(
                'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
            );
            if (focusable.length === 0) return;
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        };
        document.addEventListener('keydown', onKey);
        panelRef.current?.querySelector('[data-autofocus]')?.focus();
        return () => document.removeEventListener('keydown', onKey);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    return (
        <div
            onClick={onClose}
            className="fixed inset-0 bg-black/40 backdrop-blur-[2px] z-[300] flex items-center justify-center p-4 overflow-y-auto"
        >
            <div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-label={typeof title === 'string' ? title : undefined}
                onClick={e => e.stopPropagation()}
                className={`bg-white rounded-2xl w-full ${maxWidth} border border-[#e5ece9] shadow-xs my-auto`}
            >
                <div className="px-5 py-4 border-b border-[#e5ece9] flex items-center justify-between gap-3">
                    <h2 className="m-0 text-[15px] font-bold text-gray-900">{title}</h2>
                    <button
                        type="button"
                        onClick={onClose}
                        data-autofocus
                        aria-label="Tutup jendela"
                        className="w-8 h-8 rounded-lg bg-[#eff5f2] text-gray-500 hover:text-gray-900 flex items-center justify-center cursor-pointer transition-colors"
                    >
                        <Icon name="close" size={15} />
                    </button>
                </div>
                <div className="p-5">{children}</div>
            </div>
        </div>
    );
}

export function QRModal({ token, link, onClose }) {
    const qrRef = useRef(null);
    const [copied, setCopied] = useState(false);

    if (!token) return null;

    const download = () => {
        const canvas = qrRef.current?.querySelector('canvas');
        if (!canvas) return;
        const a = document.createElement('a');
        a.href = canvas.toDataURL('image/png');
        a.download = `QR-${token}.png`;
        a.click();
    };

    const copy = async () => {
        await navigator.clipboard.writeText(token);
        setCopied(true);
        notify(`Token ${token} disalin.`);
        setTimeout(() => setCopied(false), 1800);
    };

    return (
        <Modal isOpen onClose={onClose} title="QR Code Ujian" maxWidth="max-w-xs">
            <div className="text-center">
                <div className="inline-block p-4 border border-[#e5ece9] rounded-xl mb-4 bg-white" ref={qrRef}>
                    <QRCodeCanvas value={token} size={180} level="H" />
                </div>
                <div className="mb-1">
                    <span className="font-mono bg-blue-50 text-blue-700 border border-blue-100 rounded-lg px-3 py-1 text-[13px] font-bold tracking-widest tabular-nums inline-block">
                        {token}
                    </span>
                </div>
                {link && (
                    <p className="mt-2 mb-4 text-[11px] text-gray-500 break-all font-mono">{link}</p>
                )}
                <div className="mt-3 flex gap-2">
                    <button
                        type="button"
                        onClick={copy}
                        className="flex-1 h-10 rounded-xl bg-[#eff5f2] border border-[#e5ece9] hover:bg-[#e5ece9] text-[#1a4d43] font-semibold text-[12px] cursor-pointer transition-colors inline-flex items-center justify-center gap-1.5"
                    >
                        <Icon name="copy" size={13} />
                        {copied ? 'Tersalin' : 'Salin token'}
                    </button>
                    <button
                        type="button"
                        onClick={download}
                        className="flex-1 h-10 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-[12px] cursor-pointer transition-colors"
                    >
                        Unduh PNG
                    </button>
                </div>
            </div>
        </Modal>
    );
}
