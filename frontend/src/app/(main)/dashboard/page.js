'use client'

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/axios';
import { StatCard, RoleBadge } from '@/components/ui';

export default function DashboardPage() {
    const router = useRouter();
    const [stats, setStats] = useState({ totalExam: 0, totalKelas: 0, totalToken: 0, today: 0 });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [user, setUser] = useState(null);

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (token) {
            try {
                setUser(JSON.parse(atob(token.split('.')[1])));
            } catch {
                // token rusak: layout utama sudah menangani redirect
            }
        }

        const fetchStats = async () => {
            try {
                const res = await api.get('/api/exam');
                if (res.data.status === 200) {
                    const exams = res.data.data;
                    const today = new Date().toDateString();
                    const links = exams.flatMap(e => e.links || []);
                    setStats({
                        totalExam: exams.length,
                        totalKelas: links.length,
                        totalToken: links.reduce((sum, l) => sum + (l.tokens?.length || 0), 0),
                        today: exams.filter(e => new Date(e.createAt).toDateString() === today).length,
                    });
                }
            } catch {
                setError('Gagal memuat statistik. Coba muat ulang halaman.');
            } finally {
                setLoading(false);
            }
        };

        fetchStats();
    }, []);

    const isAdmin = user?.role === 'admin';

    return (
        <div className="view-animate">
            <div className="mb-6">
                <RoleBadge role={user?.role} />
                <p className="m-0 mt-2 text-[13px] text-gray-500">
                    {isAdmin
                        ? 'Pantau seluruh sesi mapel guru dan kelola akun pengajar.'
                        : 'Kelola sesi mapel dan bagikan token kepada peserta.'}
                </p>
            </div>

            {error && (
                <div className="mb-5 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-[12.5px]">
                    {error}
                </div>
            )}

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <StatCard
                    label={isAdmin ? 'Total Sesi Mapel' : 'Sesi Mapel Saya'}
                    value={stats.totalExam}
                    loading={loading}
                    tone={isAdmin ? 'admin' : 'hero'}
                    hint={isAdmin ? 'seluruh guru' : 'milik Anda'}
                />
                <StatCard label="Total Kelas" value={stats.totalKelas} loading={loading} />
                <StatCard label="Total Token" value={stats.totalToken} loading={loading} tone="mint" />
                <StatCard
                    label="Dibuat Hari Ini"
                    value={stats.today}
                    hint="sesi mapel baru"
                    loading={loading}
                />
            </div>

            <section className="bg-white border border-[#e5ece9] rounded-2xl p-5 mb-6">
                <h2 className="m-0 mb-4 text-[15px] font-bold text-gray-900">Aksi Cepat</h2>
                <div className="flex flex-wrap gap-2.5">
                    {isAdmin ? (
                        <>
                            <button
                                onClick={() => router.push('/kelola-guru')}
                                className="px-4 h-10 bg-[#1d4ed8] hover:bg-[#1e40af] text-white rounded-xl text-[12px] font-semibold transition-colors cursor-pointer"
                            >
                                Daftarkan Guru Baru
                            </button>
                            <button
                                onClick={() => router.push('/kelola-referensi')}
                                className="px-4 h-10 bg-white hover:bg-[#f8fbfa] border border-[#e5ece9] text-gray-700 rounded-xl text-[12px] font-semibold transition-colors cursor-pointer"
                            >
                                Kelola Mapel &amp; Kelas
                            </button>
                            <button
                                onClick={() => router.push('/ruang-ujian')}
                                className="px-4 h-10 bg-white hover:bg-[#f8fbfa] border border-[#e5ece9] text-gray-700 rounded-xl text-[12px] font-semibold transition-colors cursor-pointer"
                            >
                                Buka Monitoring Sesi Mapel
                            </button>
                        </>
                    ) : (
                        <button
                            onClick={() => router.push('/ruang-ujian')}
                            className="px-4 h-10 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-[12px] font-semibold transition-colors cursor-pointer"
                        >
                            Buat Sesi Mapel
                        </button>
                    )}
                </div>
            </section>

            <section className="bg-white border border-[#e5ece9] rounded-2xl p-5 sm:p-6">
                <h2 className="m-0 mb-4 text-[15px] font-bold text-gray-900">
                    {isAdmin ? 'Panduan Administrator' : 'Cara Menggunakan ExamFlow'}
                </h2>
                <ol className="m-0 pl-5 text-[13px] text-gray-600 space-y-2.5 leading-relaxed">
                    {isAdmin ? (
                        <>
                            <li>Buka menu <strong>Pendaftaran Guru</strong> untuk membuat akun pengajar baru.</li>
                            <li>Berikan username dan password awal kepada guru bersangkutan.</li>
                            <li>Kelola daftar <strong>Mapel &amp; Kelas</strong> agar pilihan di form sesi mapel selalu sesuai.</li>
                            <li>Buka <strong>Monitoring Sesi Mapel</strong> untuk melihat semua sesi mapel beserta kelas dan token tiap link.</li>
                            <li>Siswa memasukkan token atau memindai QR melalui aplikasi ujian Android Exmob.</li>
                        </>
                    ) : (
                        <>
                            <li>Buka menu <strong>Sesi Mapel</strong> di panel samping.</li>
                            <li>Klik <strong>Buat Sesi Mapel</strong>, pilih mapel dari daftar.</li>
                            <li>Isi link, pilih kelas-jurusan, lalu tentukan berapa token digenerate untuk link itu.</li>
                            <li>Tambah baris untuk kelas-jurusan lain bila link-nya berbeda.</li>
                            <li>Bagikan token atau QR kepada peserta; kelola sesi mapel lewat menu aksi.</li>
                        </>
                    )}
                </ol>
            </section>
        </div>
    );
}
