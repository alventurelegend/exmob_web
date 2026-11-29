'use client'

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/axios';
import { notify, ToastHost } from '@/components/toast';

export default function KelolaGuruPage() {
    const router = useRouter();
    const [user, setUser] = useState(null);
    const [authLoading, setAuthLoading] = useState(true);

    const [form, setForm] = useState({
        full_name: '',
        instansi: '',
        username: '',
        password: '',
    });
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [successData, setSuccessData] = useState(null);
    const [showPass, setShowPass] = useState(false);

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) {
            router.push('/login');
            return;
        }
        try {
            const decoded = JSON.parse(atob(token.split('.')[1]));
            setUser(decoded);
            if (decoded?.role !== 'admin') {
                router.replace('/dashboard');
                return;
            }
        } catch {
            router.push('/login');
            return;
        } finally {
            setAuthLoading(false);
        }
    }, [router]);

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleRegisterGuru = async (e) => {
        e.preventDefault();
        setLoading(true);
        setErrorMsg('');
        setSuccessData(null);

        try {
            const res = await api.post('/api/register', { ...form, role: 'guru' });
            if (res.data.status === 200) {
                setSuccessData({
                    username: form.username,
                    full_name: form.full_name,
                    instansi: form.instansi,
                });
                setForm({ full_name: '', instansi: '', username: '', password: '' });
                notify(`Akun guru ${form.username} dibuat.`);
            } else {
                setErrorMsg(res.data.message || 'Gagal mendaftarkan guru.');
            }
        } catch (err) {
            setErrorMsg(err.response?.data?.message || 'Gagal terhubung ke server.');
        } finally {
            setLoading(false);
        }
    };

    const inputClass = 'w-full h-11 px-3.5 rounded-xl bg-[#eff5f2] border border-[#e5ece9] text-[12.5px] text-gray-900 placeholder:text-gray-400 focus:outline-none focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100';
    const labelClass = 'block text-[12px] font-semibold text-gray-700 mb-1.5';

    if (authLoading) {
        return <div className="p-10 text-center text-[13px] text-gray-500">Memeriksa izin akses administrator...</div>;
    }

    if (user?.role !== 'admin') {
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
                    Daftarkan akun guru agar dapat membuat dan mengelola sesi mapel.
                </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
                <section className="lg:col-span-2 bg-white border border-[#e5ece9] rounded-2xl p-5 sm:p-6">
                    <h2 className="m-0 mb-4 pb-3 border-b border-gray-100 text-[15px] font-bold text-gray-900">
                        Formulir Akun Guru Baru
                    </h2>

                    {errorMsg && (
                        <div className="mb-4 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-[12.5px]">
                            {errorMsg}
                        </div>
                    )}

                    {successData && (
                        <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 p-4">
                            <p className="m-0 mb-1 text-[13px] font-bold text-emerald-900">Akun guru berhasil didaftarkan</p>
                            <p className="m-0 mb-3 text-[11.5px] text-emerald-800">
                                Berikan kredensial berikut kepada guru yang bersangkutan.
                            </p>
                            <div className="bg-white rounded-lg p-3 border border-emerald-200 font-mono text-[11.5px] space-y-1 text-gray-700">
                                <div><span className="text-gray-500">Nama:</span> {successData.full_name}</div>
                                <div><span className="text-gray-500">Username:</span> {successData.username}</div>
                                <div><span className="text-gray-500">Instansi:</span> {successData.instansi}</div>
                            </div>
                        </div>
                    )}

                    <form onSubmit={handleRegisterGuru} className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="full_name" className={labelClass}>Nama Lengkap Guru</label>
                                <input
                                    id="full_name"
                                    type="text"
                                    name="full_name"
                                    value={form.full_name}
                                    onChange={handleChange}
                                    required
                                    placeholder="Contoh: Budi Santoso, S.Pd"
                                    className={inputClass}
                                />
                            </div>
                            <div>
                                <label htmlFor="instansi" className={labelClass}>Sekolah / Instansi</label>
                                <input
                                    id="instansi"
                                    type="text"
                                    name="instansi"
                                    value={form.instansi}
                                    onChange={handleChange}
                                    required
                                    placeholder="Contoh: SMKN 1 Jakarta"
                                    className={inputClass}
                                />
                            </div>
                        </div>

                        <div>
                            <label htmlFor="username" className={labelClass}>Username Login</label>
                            <input
                                id="username"
                                type="text"
                                name="username"
                                value={form.username}
                                onChange={handleChange}
                                required
                                placeholder="Contoh: budi_santoso"
                                className={inputClass}
                            />
                        </div>

                        <div>
                            <label htmlFor="password" className={labelClass}>Password Awal</label>
                            <div className="relative">
                                <input
                                    id="password"
                                    type={showPass ? 'text' : 'password'}
                                    name="password"
                                    value={form.password}
                                    onChange={handleChange}
                                    required
                                    placeholder="Minimal 6 karakter"
                                    className={`${inputClass} pr-12`}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPass(v => !v)}
                                    aria-label={showPass ? 'Sembunyikan password' : 'Tampilkan password'}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg text-gray-500 hover:bg-[#eff5f2] flex items-center justify-center cursor-pointer transition-colors"
                                >
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                        {showPass ? (
                                            <>
                                                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                                                <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                                                <line x1="1" y1="1" x2="23" y2="23" />
                                            </>
                                        ) : (
                                            <>
                                                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                                <circle cx="12" cy="12" r="3" />
                                            </>
                                        )}
                                    </svg>
                                </button>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className={`w-full h-11 rounded-xl text-[12.5px] font-semibold text-white transition-colors ${
                                loading ? 'bg-[#93c5fd] cursor-not-allowed' : 'bg-[#1d4ed8] hover:bg-[#1e40af] cursor-pointer'
                            }`}
                        >
                            {loading ? 'Memproses pendaftaran...' : 'Simpan & Daftarkan Guru'}
                        </button>
                    </form>
                </section>

                <div className="space-y-4">
                    <section className="bg-white border border-[#e5ece9] rounded-2xl p-5">
                        <h3 className="m-0 mb-2 text-[13.5px] font-bold text-gray-900">Hak Akses Akun Guru</h3>
                        <ul className="m-0 pl-4 text-[12px] text-gray-600 space-y-2 list-disc leading-relaxed">
                            <li>Membuat sesi mapel dengan link berbeda per kelas-jurusan.</li>
                            <li>Setiap link mendapat token unik dan QR code sendiri.</li>
                            <li>Hanya dapat mengubah atau menghapus sesi mapel miliknya.</li>
                            <li>Tidak dapat mendaftarkan akun guru lain.</li>
                        </ul>
                    </section>

                    <section className="bg-[#eff6ff] border border-[#bfdbfe] rounded-2xl p-5">
                        <h3 className="m-0 mb-2 text-[13.5px] font-bold text-[#1d4ed8]">Tips Administrator</h3>
                        <p className="m-0 mb-3 text-[11.5px] text-[#1e40af] leading-relaxed">
                            Setelah akun dibuat, minta guru masuk melalui halaman login untuk menguji akun barunya.
                        </p>
                        <button
                            onClick={() => router.push('/ruang-ujian')}
                            className="w-full h-10 rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] text-white text-[12px] font-semibold transition-colors cursor-pointer"
                        >
                            Lihat Monitoring Ujian
                        </button>
                    </section>
                </div>
            </div>
        </div>
    );
}
