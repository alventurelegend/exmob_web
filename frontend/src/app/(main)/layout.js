'use client'

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { RoleBadge, Avatar } from '@/components/ui';
import { useConfirm } from '@/components/confirm';

const decodeToken = (token) => {
    try {
        return JSON.parse(atob(token.split('.')[1]));
    } catch {
        return null;
    }
};

const NAV_ICONS = {
    dashboard: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="14" width="7" height="7" rx="1.5" />
            <rect x="3" y="14" width="7" height="7" rx="1.5" />
        </svg>
    ),
    ujian: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
        </svg>
    ),
    guru: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <line x1="20" y1="8" x2="20" y2="14" />
            <line x1="23" y1="11" x2="17" y2="11" />
        </svg>
    ),
    referensi: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
        </svg>
    ),
};

export default function MainLayout({ children }) {
    const pathname = usePathname();
    const router = useRouter();
    const [user, setUser] = useState(null);
    const [sidebarOpen, setSidebarOpen] = useState(false);

    useEffect(() => {
        const t = localStorage.getItem('token');
        if (!t) {
            router.push('/login');
            return;
        }
        const decoded = decodeToken(t);
        if (!decoded) {
            localStorage.removeItem('token');
            router.push('/login');
            return;
        }
        // eslint-disable-next-line react-hooks/set-state-in-effect -- token di localStorage hanya bisa dibaca setelah mount
        setUser(decoded);
    }, [router]);

    useEffect(() => {
        const titles = {
            '/dashboard': 'Dasbor | ExamFlow',
            '/ruang-ujian': user?.role === 'admin' ? 'Monitoring Ujian | ExamFlow' : 'Sesi Mapel | ExamFlow',
            '/kelola-guru': 'Pendaftaran Guru | ExamFlow',
            '/kelola-referensi': 'Kelola Mapel & Kelas | ExamFlow',
        };
        document.title = titles[pathname] || 'ExamFlow';
    }, [pathname, user?.role]);

    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        router.push('/login');
    };

    const { ask, dialog: logoutDialog } = useConfirm();
    const askLogout = async () => {
        const ok = await ask({
            title: 'Keluar dari akun?',
            message: 'Anda perlu masuk kembali dengan username dan password untuk mengakses panel.',
            confirmLabel: 'Keluar',
            cancelLabel: 'Tetap di sini',
        });
        if (ok) logout();
    };

    const isAdmin = user?.role === 'admin';

    const navItems = [
        {
            href: '/dashboard',
            label: 'Dasbor',
            title: 'Dasbor',
            icon: NAV_ICONS.dashboard,
            tip: isAdmin
                ? 'Angka di dasbor mencakup sesi mapel semua guru.'
                : 'Pantau jumlah sesi, kelas, dan token Anda dari satu layar.',
        },
        {
            href: '/ruang-ujian',
            label: isAdmin ? 'Monitoring Sesi Mapel' : 'Sesi Mapel',
            title: isAdmin ? 'Monitoring Sesi Mapel' : 'Sesi Mapel',
            icon: NAV_ICONS.ujian,
            tip: isAdmin
                ? 'Periksa token tiap kelas sebelum sesi dimulai, lalu bagikan QR ke pengawas.'
                : 'Satu mapel bisa punya banyak kelas. Tiap kelas punya link dan token sendiri.',
        },
    ];

    if (isAdmin) {
        navItems.push({
            href: '/kelola-guru',
            label: 'Pendaftaran Guru',
            title: 'Pendaftaran Guru',
            icon: NAV_ICONS.guru,
            tip: 'Buat akun guru di sini, lalu serahkan username dan password awal ke guru tersebut.',
        });
        navItems.push({
            href: '/kelola-referensi',
            label: 'Mapel & Kelas',
            title: 'Kelola Mapel & Kelas',
            icon: NAV_ICONS.referensi,
            tip: 'Daftar ini mengisi dropdown form sesi mapel. Data yang masih dipakai sesi tidak bisa dihapus.',
        });
    }

    const current = navItems.find(item => item.href === pathname) || navItems[0];

    return (
        <div className="flex min-h-screen bg-[#f8fbfa]">
            {sidebarOpen && (
                <div
                    onClick={() => setSidebarOpen(false)}
                    className="fixed inset-0 bg-black/40 backdrop-blur-[2px] z-[190] lg:hidden"
                />
            )}

            <aside className={`
                fixed lg:sticky top-0 left-0 h-screen w-[240px] shrink-0 bg-white border-r border-[#e5ece9]
                flex flex-col z-[200] transition-transform duration-200 ease-out
                ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
                lg:translate-x-0
            `}>
                <div className="flex items-center justify-between px-5 pt-5 pb-4">
                    <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 border border-blue-100 flex items-center justify-center shrink-0">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src="/logo.png" alt="" className="w-full h-full object-cover rounded-xl" />
                        </div>
                        <div>
                            <span className="text-[19px] font-extrabold tracking-tight text-gray-900 leading-none block">
                                Exam<span className="text-blue-600">Flow</span>
                            </span>
                            <span className="block text-[10px] font-semibold text-[#2bb696] mt-0.5">Portal Ujian</span>
                        </div>
                    </div>
                    <button
                        onClick={() => setSidebarOpen(false)}
                        aria-label="Tutup menu"
                        className="lg:hidden w-8 h-8 rounded-lg flex items-center justify-center text-gray-500 hover:bg-[#eff5f2] cursor-pointer"
                    >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                    </button>
                </div>

                <nav className="px-3 flex-1 overflow-y-auto space-y-1" aria-label="Navigasi utama">
                    <p className="px-2 mb-2 text-[10px] font-bold uppercase tracking-widest text-gray-400">
                        Navigasi {isAdmin ? 'Admin' : 'Guru'}
                    </p>
                    {navItems.map(item => {
                        const active = pathname === item.href;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                onClick={() => setSidebarOpen(false)}
                                aria-current={active ? 'page' : undefined}
                                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] no-underline transition-colors ${
                                    active
                                        ? 'bg-blue-600 text-white font-semibold'
                                        : 'text-gray-600 font-medium hover:bg-[#eff5f2] hover:text-gray-900'
                                }`}
                            >
                                <span className="shrink-0">{item.icon}</span>
                                <span>{item.label}</span>
                            </Link>
                        );
                    })}
                </nav>

                <div className="p-4 pt-2">
                    <div className={`rounded-2xl p-4 border ${isAdmin ? 'bg-[#eff6ff] border-[#bfdbfe]' : 'bg-[#d6f3eb] border-[#a8e3d2]'}`}>
                        <h3 className={`m-0 text-[13px] font-bold ${isAdmin ? 'text-[#1d4ed8]' : 'text-[#1a4d43]'}`}>Tips {isAdmin ? 'Administrator' : 'Guru'}</h3>
                        <p className={`mt-1 mb-0 text-[11px] leading-relaxed ${isAdmin ? 'text-[#1e40af]' : 'text-[#2f5f54]'}`}>
                            {current.tip}
                        </p>
                    </div>
                </div>
            </aside>

            <div className="flex-1 flex flex-col min-w-0">
                <header className="sticky top-0 z-[100] h-16 bg-white border-b border-[#e5ece9] px-4 sm:px-6 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                        <button
                            onClick={() => setSidebarOpen(true)}
                            aria-label="Buka menu navigasi"
                            className="lg:hidden w-10 h-10 rounded-xl bg-[#eff5f2] text-gray-700 hover:bg-blue-50 hover:text-blue-700 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                        >
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                                <line x1="3" y1="6" x2="21" y2="6" />
                                <line x1="3" y1="12" x2="21" y2="12" />
                                <line x1="3" y1="18" x2="21" y2="18" />
                            </svg>
                        </button>
                        <div className="min-w-0">
                            <h1 className="m-0 text-[17px] sm:text-[19px] font-bold tracking-tight text-gray-900 leading-tight truncate">
                                {current.title}
                            </h1>
                            <p className="m-0 text-[11px] text-gray-400 truncate">ExamFlow / {current.title}</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                        <div className="hidden md:block text-right leading-tight">
                            <span className="block text-[12.5px] font-semibold text-gray-900 truncate max-w-[180px]">
                                {user?.full_name || ''}
                            </span>
                            <span className="block text-[11px] text-gray-500 truncate max-w-[180px]">
                                {user?.instansi || ''}
                            </span>
                        </div>
                        <RoleBadge role={user?.role} />
                        <Avatar name={user?.full_name} role={user?.role} />
                        <button
                            onClick={askLogout}
                            title="Keluar"
                            aria-label="Keluar dari akun"
                            className="w-9 h-9 rounded-xl bg-[#eff5f2] text-gray-500 hover:text-red-600 hover:bg-red-50 flex items-center justify-center transition-colors cursor-pointer"
                        >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                            </svg>
                        </button>
                    </div>
                </header>

                <main className="flex-1 w-full max-w-[1440px] mx-auto p-4 sm:p-5 lg:p-6">
                    {children}
                </main>

                {logoutDialog}

                <footer className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-4 border-t border-[#e5ece9] text-[11.5px] text-gray-400">
                    ExamFlow, portal ujian digital sekolah.
                </footer>
            </div>
        </div>
    );
}
