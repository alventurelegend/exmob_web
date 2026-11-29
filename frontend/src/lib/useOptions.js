'use client'

import { useCallback, useEffect, useState } from 'react';
import api from '@/lib/axios';

// ponytail: opsi referensi dianggap statis per sesi; muat ulang manual lewat reload() bila admin baru menambah.
export function useOptions() {
    const [options, setOptions] = useState({ mapel: [], kelas: [] });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const reload = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const res = await api.get('/api/options');
            setOptions({
                mapel: res.data.data?.mapel || [],
                kelas: res.data.data?.kelas || [],
            });
        } catch (e) {
            setError(e.response?.data?.message || 'Gagal memuat daftar mapel dan kelas.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        reload();
    }, [reload]);

    return { ...options, loading, error, reload };
}
