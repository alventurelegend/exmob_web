'use client'

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import api from '@/lib/axios';

export default function LoginPage() {
    const router = useRouter();
    const [form, setForm] = useState({ username: '', password: '' });
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [showPass, setShowPass] = useState(false);

    const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    useEffect(() => { document.title = 'Masuk | ExamFlow'; }, []);

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        setErrorMsg('');
        try {
            const res = await api.post('/api/login', form);
            if (res.data.status === 200) {
                localStorage.setItem('token', res.data.data.token);
                if (res.data.data.user) {
                    localStorage.setItem('user', JSON.stringify(res.data.data.user));
                }
                router.push('/dashboard');
            } else {
                setErrorMsg(res.data.message || 'Login gagal.');
            }
        } catch (err) {
            setErrorMsg(err.response?.data?.message || 'Tidak bisa terhubung ke server.');
        } finally {
            setLoading(false);
        }
    };

    const inputClass = 'w-full h-11 px-3.5 rounded-xl bg-white border border-[#e5ece9] text-[13px] text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100';

    return (
        <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-white">
            <section className="hidden lg:flex relative overflow-hidden bg-gradient-to-br from-blue-900 via-blue-600 to-cyan-400 text-white p-12 flex-col justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center overflow-hidden">
                        <Image src="/logo.png" alt="Logo ExamFlow" width={40} height={40} className="w-full h-full object-cover" />
                    </div>
                    <div>
                        <div className="text-[20px] font-extrabold tracking-tight leading-none">ExamFlow</div>
                        <div className="text-[11px] text-blue-100 mt-0.5">Portal Ujian Sekolah</div>
                    </div>
                </div>

                <div className="max-w-md">
                    <h1 className="m-0 mb-4 text-[30px] sm:text-[34px] font-extrabold tracking-tight leading-tight">
                        Kelola sesi mapel dan token dalam satu portal.
                    </h1>
                    <p className="m-0 mb-7 text-[14px] text-blue-100 leading-relaxed">
                        Guru membuat sesi mapel dengan link berbeda untuk tiap kelas-jurusan. Administrator mendaftarkan akun pengajar dan memantau seluruh token.
                    </p>
                    <ul className="m-0 p-0 list-none space-y-3 text-[13px]">
                        {[
                            'Satu mapel, banyak kelas, link dan token sendiri per kelas',
                            'QR code siap cetak untuk setiap token',
                            'Pemisahan hak akses administrator dan guru',
                        ].map(text => (
                            <li key={text} className="flex items-center gap-3">
                                <span className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                        <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                </span>
                                <span>{text}</span>
                            </li>
                        ))}
                    </ul>
                </div>

                <p className="m-0 text-[11px] text-blue-100">ExamFlow, portal ujian digital sekolah.</p>
            </section>

            <section className="flex items-center justify-center p-6 sm:p-12">
                <div className="w-full max-w-[400px]">
                    <div className="lg:hidden flex items-center gap-3 mb-7">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 overflow-hidden">
                            <Image src="/logo.png" alt="Logo ExamFlow" width={40} height={40} className="w-full h-full object-cover" />
                        </div>
                        <div>
                            <div className="text-[18px] font-extrabold tracking-tight leading-none text-gray-900">ExamFlow</div>
                            <div className="text-[10px] font-semibold text-[#2bb696] mt-0.5">Portal Ujian</div>
                        </div>
                    </div>

                    <h2 className="m-0 mb-1 text-[24px] font-bold tracking-tight text-gray-900">Masuk</h2>
                    <p className="m-0 mb-7 text-[13px] text-gray-500">Gunakan akun yang diberikan administrator sekolah.</p>

                    {errorMsg && (
                        <div className="mb-5 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-[12.5px]">
                            {errorMsg}
                        </div>
                    )}

                    <form onSubmit={handleLogin} className="space-y-4">
                        <div>
                            <label htmlFor="username" className="block text-[12px] font-semibold text-gray-700 mb-1.5">
                                Username
                            </label>
                            <input
                                id="username"
                                type="text"
                                name="username"
                                value={form.username}
                                onChange={handleChange}
                                required
                                autoComplete="username"
                                placeholder="Masukkan username"
                                className={inputClass}
                            />
                        </div>

                        <div>
                            <label htmlFor="password" className="block text-[12px] font-semibold text-gray-700 mb-1.5">
                                Password
                            </label>
                            <div className="relative">
                                <input
                                    id="password"
                                    type={showPass ? 'text' : 'password'}
                                    name="password"
                                    value={form.password}
                                    onChange={handleChange}
                                    required
                                    autoComplete="current-password"
                                    placeholder="Masukkan password"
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
                            className={`w-full h-11 rounded-xl text-[13px] font-semibold text-white transition-colors ${
                                loading ? 'bg-blue-300 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 cursor-pointer'
                            }`}
                        >
                            {loading ? 'Memproses...' : 'Masuk ke Dasbor'}
                        </button>
                    </form>

                    <p className="mt-7 mb-0 pt-5 border-t border-gray-100 text-[11.5px] text-gray-500 leading-relaxed">
                        Akun guru didaftarkan langsung oleh administrator sekolah. Hubungi administrator bila belum memiliki akun.
                    </p>
                </div>
            </section>
        </div>
    );
}
