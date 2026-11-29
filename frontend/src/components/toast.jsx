'use client'

import { useCallback, useEffect, useState } from 'react';

// Toast ringan tanpa dependency: satu pesan, auto hilang, bisa dipanggil dari mana saja di halaman.
let listeners = [];
let nextId = 1;

export function notify(message, tone = 'success') {
    const item = { id: nextId++, message, tone };
    listeners.forEach(fn => fn(item));
}

export function ToastHost() {
    const [items, setItems] = useState([]);

    useEffect(() => {
        const push = (item) => {
            setItems(prev => [...prev, item]);
            setTimeout(() => setItems(prev => prev.filter(i => i.id !== item.id)), 3200);
        };
        listeners.push(push);
        return () => { listeners = listeners.filter(fn => fn !== push); };
    }, []);

    if (items.length === 0) return null;

    const toneClass = {
        success: 'bg-[#d6f3eb] border-[#a8e3d2] text-[#1a4d43]',
        error: 'bg-red-50 border-red-200 text-red-700',
        info: 'bg-[#eff6ff] border-[#bfdbfe] text-[#1d4ed8]',
    };

    return (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[400] flex flex-col gap-2 w-[calc(100%-2rem)] max-w-sm pointer-events-none">
            {items.map(item => (
                <div
                    key={item.id}
                    role="status"
                    className={`px-4 py-2.5 rounded-xl border text-[12px] font-semibold shadow-xs ${toneClass[item.tone] || toneClass.info}`}
                >
                    {item.message}
                </div>
            ))}
        </div>
    );
}

export function useToast() {
    return useCallback((message, tone) => notify(message, tone), []);
}
