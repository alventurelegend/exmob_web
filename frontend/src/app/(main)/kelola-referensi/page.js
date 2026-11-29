'use client'

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/axios';
import { useOptions } from '@/lib/useOptions';
import { useConfirm } from '@/components/confirm';
import { notify, ToastHost } from '@/components/toast';
import { Icon } from '@/components/icons';

const inputClass = 'w-full h-10 px-3 rounded-xl bg-[#eff5f2] border border-[#e5ece9] text-[12.5px] text-gray-900 placeholder:text-gray-400 focus:outline-none focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100';

function RefPanel({ title, hint, items, idKey, onAdd, onDelete }) {
    const [nama, setNama] = useState('');
    const [err, setErr] = useState('');
    const [busy, setBusy] = useState(false);
    const { ask, dialog } = useConfirm();

    const submit = async (e) => {
        e.preventDefault();
        if (!nama.trim()) return;
        setBusy(true);
        setErr('');
        try {
            const res = await onAdd(nama.trim());
            if (res.status === 200) {
                setNama('');
                notify(`"${res.data?.nama || nama.trim()}" ditambahkan.`);
            } else {
                setErr(res.message || 'Gagal menambah data.');
            }
        } catch {
            setErr('Gagal terhubung ke server.');
        } finally {
            setBusy(false);
        }
    };

    const remove = async (id, name, dipakai) => {
        // Data yang masih dipakai sesi mapel ditolak lebih awal, tanpa perlu klik dulu.
        if (dipakai > 0) {
            setErr(`"${name}" masih dipakai di ${dipakai} sesi mapel. Ubah sesi tersebut dulu.`);
            return;
        }
        const ok = await ask({
            title: `Hapus "${name}"?`,
            message: 'Data ini akan hilang dari dropdown saat guru membuat sesi mapel baru.',
            confirmLabel: 'Hapus',
        });
        if (!ok) return;
        setErr('');
        try {
            const res = await onDelete(id);
            if (res.status === 200) notify(`"${name}" dihapus.`);
            else setErr(res.message || 'Gagal menghapus data.');
        } catch {
            setErr('Gagal terhubung ke server.');
        }
    };

    return (
        <section className="bg-white border border-[#e5ece9] rounded-2xl p-5">
            {dialog}
            <h2 className="m-0 mb-1 text-[15px] font-bold text-gray-900">{title}</h2>
            <p className="m-0 mb-4 text-[11.5px] text-gray-500">{hint}</p>

            <form onSubmit={submit} className="flex gap-2 mb-3">
                <input
                    value={nama}
                    onChange={e => setNama(e.target.value)}
                    maxLength={100}
                    required
                    placeholder="Tulis nama baru..."
                    aria-label={`Nama ${title}`}
                    className={inputClass}
                />
                <button
                    type="submit"
                    disabled={busy}
                    className={`px-4 h-10 rounded-xl text-white text-[12px] font-semibold shrink-0 transition-colors ${
                        busy ? 'bg-blue-300 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 cursor-pointer'
                    }`}
                >
                    Tambah
                </button>
            </form>

            {err && (
                <p className="m-0 mb-3 text-[11.5px] font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    {err}
                </p>
            )}

            {items.length === 0 ? (
                <p className="m-0 py-4 text-center text-[12px] text-gray-500">Belum ada data.</p>
            ) : (
                <ul className="m-0 p-0 list-none divide-y divide-[#f0f4f2] max-h-[420px] overflow-y-auto">
                    {items.map(item => (
                        <li key={item[idKey]} className="py-2 px-1 flex items-center justify-between gap-2">
                            <span className="text-[12.5px] font-medium text-gray-800 min-w-0 break-words">
                                {item.nama}
                                {item.dipakai > 0 && (
                                    <span className="ml-2 text-[10.5px] font-semibold text-[#1d4ed8] bg-[#eff6ff] border border-[#bfdbfe] rounded-full px-2 py-0.5 whitespace-nowrap">
                                        {item.dipakai} sesi
                                    </span>
                                )}
                            </span>
                            <button
                                type="button"
                                onClick={() => remove(item[idKey], item.nama, item.dipakai || 0)}
                                aria-label={`Hapus ${item.nama}`}
                                disabled={item.dipakai > 0}
                                title={item.dipakai > 0 ? 'Masih dipakai sesi mapel' : 'Hapus'}
                                className={`rounded-lg px-2 py-1 transition-colors shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold ${
                                    item.dipakai > 0
                                        ? 'text-gray-300 cursor-not-allowed'
                                        : 'text-red-600 hover:bg-red-50 cursor-pointer'
                                }`}
                            >
                                <Icon name="trash" size={12} />
                                Hapus
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}

export default function KelolaReferensiPage() {
    const router = useRouter();
    const [authLoading, setAuthLoading] = useState(true);
    const [isAdminUser, setIsAdminUser] = useState(false);
    const { mapel, kelas, loading, error, reload } = useOptions();

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) {
            router.push('/login');
            return;
        }
        try {
            const decoded = JSON.parse(atob(token.split('.')[1]));
            if (decoded?.role !== 'admin') {
                router.replace('/dashboard');
                return;
            }
            setIsAdminUser(true);
        } catch {
            router.push('/login');
            return;
        } finally {
            setAuthLoading(false);
        }
    }, [router]);

    const addMapel = async (nama) => {
        const data = (await api.post('/api/mapel', { nama })).data;
        reload();
        return data;
    };
    const deleteMapel = async (id) => {
        const data = (await api.delete(`/api/mapel/${id}`)).data;
        reload();
        return data;
    };
    const addKelas = async (nama) => {
        const data = (await api.post('/api/kelas', { nama })).data;
        reload();
        return data;
    };
    const deleteKelas = async (id) => {
        const data = (await api.delete(`/api/kelas/${id}`)).data;
        reload();
        return data;
    };

    if (authLoading) {
        return <div className="p-10 text-center text-[13px] text-gray-500">Memeriksa izin akses administrator...</div>;
    }

    if (!isAdminUser) {
        return (
            <div className="bg-white border border-[#e5ece9] rounded-2xl p-8 text-center max-w-lg mx-auto">
                <h2 className="m-0 mb-2 text-[16px] font-bold text-gray-900">Akses terbatas</h2>
                <p className="m-0 mb-5 text-[12.5px] text-gray-600">Halaman ini hanya untuk akun dengan peran administrator.</p>
                <button
                    onClick={() => router.push('/dashboard')}
                    className="px-4 h-10 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-[12px] font-semibold transition-colors cursor-pointer"
                >
                    Kembali ke Dasbor
                </button>
            </div>
        );
    }

    return (
        <div className="view-animate">
            <ToastHost />
            <div className="mb-5">
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#dbeafe] text-[#1d4ed8] text-[11px] font-bold">
                    Panel Administrator
                </span>
                <p className="m-0 mt-2 text-[13px] text-gray-500">
                    Daftar ini dipakai dropdown saat guru membuat sesi mapel.
                </p>
            </div>

            {error && (
                <div className="mb-5 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-[12.5px] flex items-center justify-between gap-3">
                    <span>{error}</span>
                    <button type="button" onClick={reload} className="font-semibold underline cursor-pointer shrink-0">
                        Muat ulang
                    </button>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
                <RefPanel
                    title="Mata Pelajaran"
                    hint="Contoh: Bahasa Indonesia, Matematika."
                    items={mapel}
                    idKey="id_mapel"
                    onAdd={addMapel}
                    onDelete={deleteMapel}
                />
                <RefPanel
                    title="Kelas - Jurusan"
                    hint="Contoh: 10 TP, 11 TKJ. Tulis lengkap dengan tingkatnya."
                    items={kelas}
                    idKey="id_kelas"
                    onAdd={addKelas}
                    onDelete={deleteKelas}
                />
            </div>

            {loading && <p className="mt-4 text-[12px] text-gray-500">Memperbarui daftar...</p>}
        </div>
    );
}
