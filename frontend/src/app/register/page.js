'use client'

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function RegisterRedirectPage() {
    const router = useRouter();
    const [isAdmin, setIsAdmin] = useState(false);

    useEffect(() => {
        document.title = 'Pendaftaran Akun | ExamFlow';
        const token = localStorage.getItem('token');
        if (token) {
            try {
                const user = JSON.parse(atob(token.split('.')[1]));
                if (user?.role === 'admin') {
                    // eslint-disable-next-line react-hooks/set-state-in-effect -- token di localStorage hanya bisa dibaca setelah mount
                    setIsAdmin(true);
                    router.replace('/kelola-guru');
                    return;
                }
            } catch {
                // Abaikan kesalahan decode token
            }
        }
    }, [router]);

    return (
        <div className="min-h-screen grid place-items-center p-6 bg-[#f8fbfa]">
            <div className="max-w-md w-full bg-white border border-[#e5ece9] rounded-2xl p-8 text-center">
                <h1 className="m-0 mb-2 text-[18px] font-bold text-gray-900">Pendaftaran Akun Guru</h1>
                <p className="m-0 mb-6 text-[12.5px] text-gray-600 leading-relaxed">
                    Pendaftaran terbuka tidak diaktifkan. Akun guru hanya didaftarkan langsung oleh administrator melalui panel admin.
                </p>
                <div className="flex flex-col gap-2.5">
                    {isAdmin ? (
                        <Link
                            href="/kelola-guru"
                            className="w-full h-11 py-3 px-4 bg-[#1d4ed8] hover:bg-[#1e40af] text-white rounded-xl text-[12.5px] font-semibold transition-colors no-underline block"
                        >
                            Buka Panel Pendaftaran Guru
                        </Link>
                    ) : (
                        <Link
                            href="/login"
                            className="w-full h-11 py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-[12.5px] font-semibold transition-colors no-underline block"
                        >
                            Kembali ke Halaman Masuk
                        </Link>
                    )}
                </div>
            </div>
        </div>
    );
}
