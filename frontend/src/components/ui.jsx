'use client'

import { useState } from 'react';
import { Icon } from '@/components/icons';
import { notify } from '@/components/toast';

export function RoleBadge({ role }) {
    const isAdmin = role === 'admin';
    return (
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wide ${isAdmin ? 'bg-[#dbeafe] text-[#1d4ed8]' : 'bg-blue-100 text-blue-700'}`}>
            {isAdmin ? 'Admin' : 'Guru'}
        </span>
    );
}

export function StatusBadge({ tone = 'neutral', children }) {
    const tones = {
        success: 'bg-emerald-50 border border-emerald-200 text-emerald-800',
        error: 'bg-red-50 border border-red-200 text-red-700',
        warning: 'bg-amber-50 border border-amber-200 text-amber-700',
        neutral: 'bg-[#eff5f2] border border-[#e5ece9] text-gray-600',
        info: 'bg-blue-50 border border-blue-100 text-blue-700',
        mint: 'bg-[#d6f3eb] border border-[#a8e3d2] text-[#1a4d43]',
    };
    return (
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${tones[tone] || tones.neutral}`}>
            {children}
        </span>
    );
}

export function Avatar({ name, role = 'guru', size = 'w-8 h-8 text-[11px]' }) {
    const initials = name?.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase() || '?';
    const isAdmin = role === 'admin';
    return (
        <div className={`${size} rounded-full flex items-center justify-center font-bold shrink-0 ${isAdmin ? 'bg-[#1d4ed8] text-white' : 'bg-blue-600 text-white'}`}>
            {initials}
        </div>
    );
}

export function StatCard({ label, value, hint, tone = 'default', loading }) {
    const styles = {
        hero: 'bg-[#e3f2c1] border-[#d5e8a9]',
        admin: 'bg-[#eff6ff] border-[#bfdbfe]',
        mint: 'bg-white border-[#e5ece9]',
        default: 'bg-white border-[#e5ece9]',
    };
    const labelClass = {
        hero: 'text-[#3d5a2a]',
        admin: 'text-[#1d4ed8]',
        mint: 'text-gray-500',
        default: 'text-gray-500',
    };
    const valueClass = {
        hero: 'text-[#1a2e12]',
        admin: 'text-gray-900',
        mint: 'text-[#1a4d43]',
        default: 'text-gray-900',
    };
    const hintClass = {
        hero: 'text-[#4b6b33]',
        admin: 'text-[#2563eb]',
        mint: 'text-[#2bb696]',
        default: 'text-gray-500',
    };
    const t = styles[tone] ? tone : 'default';

    return (
        <div className={`${styles[t]} border rounded-2xl p-5`}>
            <p className={`m-0 text-[12px] font-semibold ${labelClass[t]}`}>{label}</p>
            <p className={`m-0 mt-1 text-[28px] font-extrabold tabular-nums leading-none ${valueClass[t]}`}>
                {loading ? '...' : value}
            </p>
            {hint && <p className={`m-0 mt-1.5 text-[11px] font-medium ${hintClass[t]}`}>{hint}</p>}
        </div>
    );
}

export function TokenBadge({ token, className = '' }) {
    const [shown, setShown] = useState(false);
    const display = token || '';
    const masked = display.length > 3 ? `${display.slice(0, 3)}••••` : display;

    const copy = async (e) => {
        e.stopPropagation();
        try {
            await navigator.clipboard.writeText(display);
            notify(`Token ${display} disalin.`);
        } catch {
            notify('Browser menolak akses clipboard. Buka QR untuk menyalin manual.', 'error');
        }
    };

    return (
        <span className={`inline-flex items-stretch rounded-lg border border-blue-100 bg-blue-50 overflow-hidden ${className}`}>
            {/* Karena token sengaja disamarkan, buka/tutup dibuat eksplisit lewat tap, bukan hanya hover. */}
            <button
                type="button"
                onClick={() => setShown(s => !s)}
                aria-pressed={shown}
                aria-label={shown ? 'Sembunyikan token' : `Tampilkan token ${masked}`}
                title={shown ? 'Sembunyikan token' : 'Tampilkan token'}
                className="font-mono font-bold text-[11.5px] text-blue-700 px-2.5 py-1 tracking-wider tabular-nums transition-colors hover:bg-blue-100 cursor-pointer"
            >
                {shown ? display : masked}
            </button>
            <button
                type="button"
                onClick={copy}
                aria-label={`Salin token ${masked}`}
                title="Salin token"
                className="px-1.5 text-blue-700 border-l border-blue-100 hover:bg-blue-100 transition-colors cursor-pointer inline-flex items-center"
            >
                <Icon name="copy" size={11} />
            </button>
        </span>
    );
}
