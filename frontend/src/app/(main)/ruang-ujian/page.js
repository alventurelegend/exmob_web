'use client'

import { useState, useEffect, useRef, Fragment } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/axios';
import { Modal, QRModal } from '@/components/modal';
import { LinkRows, emptyLink, duplicatesKelas, MapelSelect, UniformTokenToggle } from '@/components/linkEditor';
import { TokenBadge, RoleBadge, StatusBadge } from '@/components/ui';
import { Icon } from '@/components/icons';
import { ConfirmDialog } from '@/components/confirm';
import { notify, ToastHost } from '@/components/toast';
import { useOptions } from '@/lib/useOptions';

const copyToken = async (token) => {
    try {
        await navigator.clipboard.writeText(token);
        notify(`Token ${token} disalin.`);
    } catch {
        notify('Browser menolak akses clipboard. Salin token manual dari tombol QR.', 'error');
    }
};

function ActionDropdown({ item, isOwner, onEdit, onDelete, onOpenLink, onCopyToken, onExport }) {
    const [open, setOpen] = useState(false);
    const [pos, setPos] = useState({ top: 0, right: 0 });
    const btnRef = useRef(null);
    const menuRef = useRef(null);

    const toggle = (e) => {
        e.stopPropagation();
        if (!open) {
            const rect = btnRef.current.getBoundingClientRect();
            const menuHeight = menuRef.current?.offsetHeight || 160;
            const openUp = rect.bottom + 6 + menuHeight > window.innerHeight;
            setPos({
                top: openUp ? Math.max(6, rect.top - menuHeight - 6) : rect.bottom + 6,
                right: Math.max(6, window.innerWidth - rect.right),
            });
        }
        setOpen(p => !p);
    };

    useEffect(() => {
        if (!open) return;
        const close = () => setOpen(false);
        const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
        // setTimeout: listener jangan menangkap klik pembuka yang masih berjalan di fase bubble yang sama
        const id = setTimeout(() => document.addEventListener('click', close), 0);
        document.addEventListener('keydown', onKey);
        return () => {
            clearTimeout(id);
            document.removeEventListener('click', close);
            document.removeEventListener('keydown', onKey);
        };
    }, [open]);

    const firstToken = item.links?.[0]?.tokens?.[0];
    const menuItems = [
        { icon: 'copy', label: 'Salin Token Pertama', fn: () => { if (firstToken) onCopyToken(firstToken); }, disabled: !firstToken },
        { icon: 'external', label: 'Buka Link Pertama', fn: () => { if (item.links?.[0]) onOpenLink(item.links[0].link_form); }, disabled: !item.links?.[0] },
        { icon: 'download', label: 'Ekspor Token ke Excel', fn: () => onExport(item), disabled: !item.links?.length },
    ];

    if (isOwner) {
        menuItems.push(null);
        menuItems.push({ icon: 'edit', label: 'Edit Sesi Mapel', fn: () => onEdit(item) });
        menuItems.push({ icon: 'trash', label: 'Hapus Sesi Mapel', fn: () => onDelete(item), danger: true });
    }

    return (
        <div className="relative inline-block">
            <button
                ref={btnRef}
                type="button"
                onClick={toggle}
                aria-haspopup="menu"
                aria-expanded={open}
                aria-label="Menu aksi sesi mapel"
                className="w-8 h-8 bg-white border border-[#e5ece9] hover:border-blue-600 rounded-lg cursor-pointer inline-flex items-center justify-center text-gray-700 transition-colors"
            >
                <Icon name="more" size={16} />
            </button>

            {open && (
                <div
                    ref={menuRef}
                    role="menu"
                    onClick={e => e.stopPropagation()}
                    style={{ top: pos.top, right: pos.right }}
                    className="fixed z-[9999] bg-white border border-[#e5ece9] rounded-xl shadow-xs min-w-[210px] overflow-hidden py-1"
                >
                    {menuItems.map((a, i) => a === null ? (
                        <div key={i} className="h-px bg-[#f0f4f2] my-1" />
                    ) : (
                        <button
                            key={i}
                            type="button"
                            role="menuitem"
                            disabled={a.disabled}
                            onClick={() => {
                                setOpen(false);
                                a.fn();
                            }}
                            className={`w-full flex items-center gap-2.5 px-3.5 py-2 bg-transparent border-none text-left text-[12px] font-medium transition-colors ${
                                a.disabled
                                    ? 'text-gray-300 cursor-not-allowed'
                                    : a.danger
                                        ? 'text-red-600 hover:bg-red-50 cursor-pointer'
                                        : 'text-gray-700 hover:bg-[#eff5f2] cursor-pointer'
                            }`}
                        >
                            <span className="w-4 flex items-center justify-center shrink-0">
                                <Icon name={a.icon} size={13} />
                            </span>
                            <span>{a.label}</span>
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}

function TokenRow({ token, onShowQR }) {
    return (
        <span className="inline-flex items-center gap-1.5">
            <TokenBadge token={token} />
            <button
                type="button"
                onClick={() => onShowQR({ token, link_form: '' })}
                aria-label={`Tampilkan QR untuk token ${token}`}
                className="w-7 h-7 rounded-lg bg-white border border-[#e5ece9] text-[#1a4d43] hover:bg-[#2bb696] hover:text-white hover:border-[#2bb696] flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
                <Icon name="qr" size={13} />
            </button>
        </span>
    );
}

// Daftar kelas-jurusan: nama kelas, link, token chips + QR per token.
function KelasList({ links, onShowQR }) {
    if (!links?.length) {
        return <p className="m-0 text-[12px] text-gray-500">Sesi mapel ini belum memiliki kelas.</p>;
    }

    return (
        <ul className="m-0 p-0 list-none grid gap-2 grid-cols-[repeat(auto-fill,minmax(260px,1fr))]">
            {links.map((link, index) => (
                <li
                    key={link.id_kelas || index}
                    className="bg-[#eff5f2] border border-[#e5ece9] rounded-xl px-3 py-2.5 min-w-0"
                >
                    <div className="flex items-baseline justify-between gap-2 flex-wrap">
                        <span className="text-[12px] font-bold text-gray-900">
                            {link.kelas_jurusan || `Kelas ${index + 1}`}
                        </span>
                        <span className="text-[10.5px] font-semibold text-[#2bb696] tabular-nums">
                            {(link.tokens || []).length} token
                        </span>
                    </div>
                    <a
                        href={link.link_form}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-0.5 text-[11px] text-gray-500 hover:text-blue-600 font-mono truncate block transition-colors"
                        title={link.link_form}
                    >
                        {link.link_form}
                    </a>
                    <ul className="m-0 mt-2 p-0 list-none flex flex-wrap gap-1.5">
                        {(link.tokens || []).map(token => (
                            <TokenRow key={token} token={token} onShowQR={onShowQR} />
                        ))}
                    </ul>
                </li>
            ))}
        </ul>
    );
}

function LinkSummary({ links }) {
    const totalKelas = links?.length || 0;
    const totalToken = (links || []).reduce((sum, l) => sum + (l.tokens?.length || 0), 0);
    return (
        <div className="flex items-center gap-1.5 flex-wrap">
            <StatusBadge tone="info">{totalKelas} kelas</StatusBadge>
            <StatusBadge tone="mint">{totalToken} token</StatusBadge>
        </div>
    );
}

export default function SesiMapelPage() {
    const router = useRouter();
    const [user, setUser] = useState(null);
    const [list, setList] = useState([]);
    const [fetching, setFetching] = useState(true);
    const [fetchError, setFetchError] = useState('');
    const [expanded, setExpanded] = useState(null);

    const [createModal, setCreateModal] = useState(false);
    const [createMapel, setCreateMapel] = useState('');
    const [createLinks, setCreateLinks] = useState([emptyLink()]);
    const [createUniform, setCreateUniform] = useState(false);
    const [createUniformCount, setCreateUniformCount] = useState(1);
    const [createErr, setCreateErr] = useState('');
    const [creating, setCreating] = useState(false);

    const [editModal, setEditModal] = useState({ open: false, id: null, judul: '', links: [] });
    const [editUniform, setEditUniform] = useState(false);
    const [editUniformCount, setEditUniformCount] = useState(1);
    const [editErr, setEditErr] = useState('');
    const [updating, setUpdating] = useState(false);
    const [editExisting, setEditExisting] = useState({});

    const [search, setSearch] = useState('');
    const [filterKelas, setFilterKelas] = useState('');
    const [expandAll, setExpandAll] = useState(false);

    const [qrData, setQrData] = useState(null);
    const [resultData, setResultData] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [exporting, setExporting] = useState('');

    const { mapel, kelas: kelasList, loading: optionsLoading, error: optionsError, reload: reloadOptions } = useOptions();

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) {
            router.push('/login');
            return;
        }
        try {
            setUser(JSON.parse(atob(token.split('.')[1])));
        } catch {
            // token rusak: layout utama sudah menangani redirect
        }
        fetchList();
        // eslint-disable-next-line react-hooks/exhaustive-deps -- fetch sekali saat mount
    }, [router]);

    const fetchList = async () => {
        setFetching(true);
        setFetchError('');
        try {
            const res = await api.get('/api/exam');
            if (res.data.status === 200) {
                setList([...res.data.data].sort((a, b) => b.id_exam - a.id_exam));
            }
        } catch (e) {
            if (e.response?.status === 401) {
                localStorage.removeItem('token');
                router.push('/login');
                return;
            }
            setFetchError('Gagal memuat sesi mapel. Periksa koneksi lalu coba lagi.');
        } finally {
            setFetching(false);
        }
    };

    const resetCreate = () => {
        setCreateModal(false);
        setCreateMapel('');
        setCreateLinks([emptyLink()]);
        setCreateUniform(false);
        setCreateUniformCount(1);
        setCreateErr('');
    };

    const validateLinks = (links) => {
        if (links.some(l => !l.link_form.trim())) return 'Semua baris harus memiliki link formulir.';
        if (links.some(l => !l.id_kelas)) return 'Semua baris harus memilih kelas-jurusan.';
        if (duplicatesKelas(links)) return 'Kelas-jurusan yang sama tidak boleh dipilih dua kali.';
        return '';
    };

    const toPayloadLinks = (links, uniform, uniformCount) =>
        links.map(({ id_kelas, link_form, token_count }) => ({
            id_kelas: Number(id_kelas),
            link_form,
            token_count: Math.min(20, Math.max(1, Number(uniform ? uniformCount : token_count) || 1)),
        }));

    const handleCreate = async (e) => {
        e.preventDefault();
        setCreateErr('');

        const err = validateLinks(createLinks);
        if (err) {
            setCreateErr(err);
            return;
        }

        setCreating(true);
        try {
            const res = await api.post('/api/exam', {
                judul: createMapel,
                links: toPayloadLinks(createLinks, createUniform, createUniformCount),
            });
            if (res.data.status === 200) {
                setResultData(res.data.data);
                resetCreate();
                notify('Sesi mapel dibuat. Bagikan token ke peserta.');
                fetchList();
            } else {
                setCreateErr(res.data.message || 'Gagal membuat sesi mapel.');
            }
        } catch (e) {
            setCreateErr(e.response?.data?.message || 'Koneksi ke server bermasalah.');
        } finally {
            setCreating(false);
        }
    };

    const handleExport = async (item) => {
        setExporting(item ? item.id_exam : 'all');
        try {
            const res = await api.get(item ? `/api/exam/export/${item.id_exam}` : '/api/exam/export', {
                responseType: 'blob',
            });
            const blob = new Blob([res.data], {
                type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = item
                ? `rekap-token-${(item.judul || 'sesi').replace(/[^\w\-]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase()}.xlsx`
                : 'rekap-token-semua-sesi.xlsx';
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(url);
            notify(item ? `Rekap "${item.judul}" diunduh.` : 'Rekap semua sesi diunduh.');
        } catch {
            notify('Gagal membuat file ekspor.', 'error');
        } finally {
            setExporting('');
        }
    };

    const handleDelete = async (item) => {
        setDeleting(true);
        try {
            await api.delete(`/api/exam/${item.id_exam}`);
            setDeleteTarget(null);
            notify(`Sesi "${item.judul}" dihapus.`);
            fetchList();
        } catch (err) {
            notify(err.response?.data?.message || 'Gagal menghapus sesi mapel.', 'error');
        } finally {
            setDeleting(false);
        }
    };

    const openEdit = (item) => {
        setEditErr('');
        const links = (item.links?.length ? item.links : [{}]).map(l => ({
            id_kelas: l.id_kelas ? String(l.id_kelas) : '',
            kelas_jurusan: l.kelas_jurusan || '',
            link_form: l.link_form || '',
            token_count: l.tokens?.length || 1,
        }));
        // Jumlah token lama per kelas, dipakai untuk peringatan token yang akan hilang.
        setEditExisting(Object.fromEntries(
            (item.links || []).map(l => [Number(l.id_kelas), (l.tokens || []).length])
        ));
        // Selalu mulai tanpa mode uniform: guru yang mengaktifkan sendiri.
        setEditUniform(false);
        setEditUniformCount(links[0]?.token_count || 1);
        setEditModal({
            open: true,
            id: item.id_exam,
            judul: item.judul || '',
            links,
        });
    };

    const handleUpdate = async (e) => {
        e.preventDefault();
        setEditErr('');

        const err = validateLinks(editModal.links);
        if (err) {
            setEditErr(err);
            return;
        }

        setUpdating(true);
        try {
            const res = await api.put(`/api/exam/${editModal.id}`, {
                judul: editModal.judul,
                links: toPayloadLinks(editModal.links, editUniform, editUniformCount),
            });
            if (res.data.status === 200) {
                setEditModal({ open: false, id: null, judul: '', links: [] });
                setEditUniform(false);
                setEditUniformCount(1);
                notify('Perubahan sesi mapel disimpan.');
                fetchList();
            } else {
                setEditErr(res.data.message || 'Gagal memperbarui ujian.');
            }
        } catch (err) {
            setEditErr(err.response?.data?.message || 'Gagal memperbarui ujian.');
        } finally {
            setUpdating(false);
        }
    };

    const fmtDate = (d) => d ? new Date(d).toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-';

    const isAdmin = user?.role === 'admin';
    const totalKelas = list.reduce((sum, item) => sum + (item.links?.length || 0), 0);
    const totalToken = list.reduce((sum, item) => sum + (item.links?.reduce((s, l) => s + (l.tokens?.length || 0), 0) || 0), 0);
    const uniformHint = (count) => `Semua kelas akan mendapat ${Math.min(20, Math.max(1, Number(count) || 1))} token.`;

    const q = search.trim().toLowerCase();
    const filtered = list.filter(item => {
        const matchSearch = !q
            || (item.judul || '').toLowerCase().includes(q)
            || (item.guru_name || '').toLowerCase().includes(q);
        const matchKelas = !filterKelas
            || (item.links || []).some(l => String(l.id_kelas) === filterKelas);
        return matchSearch && matchKelas;
    });

    const isExpanded = (id) => expandAll || expanded === id;
    const toggleExpand = (id) => {
        setExpandAll(false);
        setExpanded(expanded === id ? null : id);
    };

    return (
        <div className="view-animate">
            <ToastHost />
            <Modal isOpen={createModal} onClose={resetCreate} title="Buat Sesi Mapel Baru">
                <form onSubmit={handleCreate} className="space-y-3.5">
                    <MapelSelect
                        value={createMapel}
                        mapelList={mapel}
                        onChange={setCreateMapel}
                    >
                        <UniformTokenToggle
                            id="create-uniform-token"
                            checked={createUniform}
                            onToggle={setCreateUniform}
                            count={createUniformCount}
                            onCountChange={setCreateUniformCount}
                        />
                    </MapelSelect>
                    {createUniform && (
                        <p className="m-0 text-[11px] text-gray-500">{uniformHint(createUniformCount)}</p>
                    )}
                    {optionsError && (
                        <div className="bg-red-50 text-red-700 border border-red-200 rounded-xl px-3.5 py-2.5 text-[12px]">
                            {optionsError}{' '}
                            <button type="button" onClick={reloadOptions} className="font-semibold underline cursor-pointer">Coba muat ulang</button>
                        </div>
                    )}

                    <div>
                        <span className="block text-[12px] font-semibold text-gray-700 mb-1.5">Kelas &amp; Link</span>
                        <LinkRows links={createLinks} kelasList={kelasList} onChange={setCreateLinks} uniform={createUniform} />
                    </div>

                    {createErr && (
                        <div className="bg-red-50 text-red-700 border border-red-200 rounded-xl px-3.5 py-2.5 text-[12px]">
                            {createErr}
                        </div>
                    )}

                    <div className="flex gap-2.5 pt-1">
                        <button
                            type="submit"
                            disabled={creating || optionsLoading}
                            className={`flex-1 h-10 rounded-xl font-semibold text-[12px] text-white transition-colors ${
                                creating || optionsLoading ? 'bg-blue-300 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 cursor-pointer'
                            }`}
                        >
                            {creating ? 'Memproses...' : 'Buat Sesi Mapel'}
                        </button>
                        <button
                            type="button"
                            onClick={resetCreate}
                            className="px-4 h-10 rounded-xl bg-[#eff5f2] hover:bg-gray-200 text-gray-700 font-semibold text-[12px] transition-colors cursor-pointer"
                        >
                            Batal
                        </button>
                    </div>
                </form>
            </Modal>

            <Modal
                isOpen={editModal.open}
                onClose={() => setEditModal({ open: false, id: null, judul: '', links: [] })}
                title="Edit Sesi Mapel"
                maxWidth="max-w-2xl"
            >
                <form onSubmit={handleUpdate} className="space-y-3.5">
                    <MapelSelect
                        id="edit-mapel"
                        value={editModal.judul}
                        mapelList={mapel}
                        onChange={judul => setEditModal(p => ({ ...p, judul }))}
                    >
                        <UniformTokenToggle
                            id="edit-uniform-token"
                            checked={editUniform}
                            onToggle={setEditUniform}
                            count={editUniformCount}
                            onCountChange={setEditUniformCount}
                        />
                    </MapelSelect>
                    {editUniform && (
                        <p className="m-0 text-[11px] text-gray-500">{uniformHint(editUniformCount)}</p>
                    )}
                    {editUniform && Object.values(editExisting).some(n => n > Math.min(20, Math.max(1, Number(editUniformCount) || 1))) && (
                        <p className="m-0 text-[11px] font-semibold text-amber-700">
                            Kelas dengan token lebih banyak dari angka ini akan kehilangan token lamanya secara permanen.
                        </p>
                    )}

                    <div>
                        <span className="block text-[12px] font-semibold text-gray-700 mb-1.5">Kelas &amp; Link</span>
                        <LinkRows
                            links={editModal.links}
                            kelasList={kelasList}
                            onChange={links => setEditModal(p => ({ ...p, links }))}
                            uniform={editUniform}
                            existingTokens={editExisting}
                        />
                    </div>

                    {editErr && (
                        <div className="bg-red-50 text-red-700 border border-red-200 rounded-xl px-3.5 py-2.5 text-[12px]">
                            {editErr}
                        </div>
                    )}

                    <div className="flex gap-2.5 pt-1">
                        <button
                            type="submit"
                            disabled={updating}
                            className={`flex-1 h-10 rounded-xl font-semibold text-[12px] text-white transition-colors ${
                                updating ? 'bg-blue-300 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 cursor-pointer'
                            }`}
                        >
                            {updating ? 'Menyimpan...' : 'Simpan Perubahan'}
                        </button>
                        <button
                            type="button"
                            onClick={() => setEditModal({ open: false, id: null, judul: '', links: [] })}
                            className="px-4 h-10 rounded-xl bg-[#eff5f2] hover:bg-gray-200 text-gray-700 font-semibold text-[12px] transition-colors cursor-pointer"
                        >
                            Batal
                        </button>
                    </div>
                </form>
            </Modal>

            <QRModal
                token={qrData?.token}
                link={qrData?.link_form}
                onClose={() => setQrData(null)}
            />

            <Modal
                isOpen={!!resultData}
                onClose={() => setResultData(null)}
                title="Sesi Mapel Berhasil Dibuat"
                maxWidth="max-w-xl"
            >
                {resultData && (
                    <div className="space-y-3">
                        <p className="m-0 text-[12.5px] text-gray-600">
                            {resultData.judul} siap dibagikan. Bagikan token atau QR masing-masing kelas.
                        </p>
                        <KelasList links={resultData.links} onShowQR={setQrData} />
                        <button
                            type="button"
                            onClick={() => setResultData(null)}
                            className="w-full h-10 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[12px] font-semibold transition-colors cursor-pointer"
                        >
                            Selesai
                        </button>
                    </div>
                )}
            </Modal>

            <ConfirmDialog
                open={!!deleteTarget}
                title="Hapus sesi mapel?"
                message={deleteTarget
                    ? `Sesi "${deleteTarget.judul}" beserta ${(deleteTarget.links || []).reduce((s, l) => s + (l.tokens?.length || 0), 0)} token akan dihapus. Token yang sudah dibagikan tidak dapat dipulihkan.`
                    : ''}
                confirmLabel="Hapus permanen"
                busy={deleting}
                onConfirm={() => handleDelete(deleteTarget)}
                onCancel={() => setDeleteTarget(null)}
            />

            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-5">
                <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                        <RoleBadge role={user?.role} />
                        {!fetching && (
                            <span className="text-[11px] font-semibold text-gray-400 tabular-nums">
                                {filtered.length === list.length ? `${list.length} sesi` : `${filtered.length} dari ${list.length} sesi`}
                            </span>
                        )}
                    </div>
                    <p className="m-0 mt-2 text-[13px] text-gray-500">
                        {isAdmin
                            ? 'Seluruh sesi mapel guru beserta kelas dan token.'
                            : 'Kelola sesi mapel, link per kelas, token, dan QR code.'}
                    </p>                </div>
                <div className="flex items-center gap-2 shrink-0 self-start">
                    <button
                        type="button"
                        onClick={() => handleExport(null)}
                        disabled={!list.length || exporting === 'all'}
                        className="h-10 px-3.5 bg-white border border-[#e5ece9] hover:border-blue-600 text-gray-700 rounded-xl text-[12px] font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 disabled:text-gray-300 disabled:hover:border-[#e5ece9] disabled:cursor-not-allowed"
                    >
                        <Icon name="download" size={13} />
                        {exporting === 'all' ? 'Menyiapkan...' : 'Ekspor Semua'}
                    </button>
                    <button
                        type="button"
                        onClick={() => setCreateModal(true)}
                        className="h-10 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-[12px] font-semibold transition-colors cursor-pointer shrink-0 inline-flex items-center gap-1.5"
                    >
                        <Icon name="plus" size={13} />
                        Buat Sesi Mapel
                    </button>
                </div>
            </div>

            {list.length > 0 && (
                <div className="flex flex-col sm:flex-row gap-2 mb-4">
                    <div className="relative flex-1 min-w-0">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                            <Icon name="search" size={14} />
                        </span>
                        <input
                            type="search"
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            placeholder={isAdmin ? 'Cari mapel atau nama guru...' : 'Cari mapel...'}
                            aria-label="Cari sesi mapel"
                            className="w-full h-10 pl-9 pr-3 rounded-xl bg-white border border-[#e5ece9] text-[12.5px] text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                        />
                    </div>
                    <select
                        value={filterKelas}
                        onChange={e => setFilterKelas(e.target.value)}
                        aria-label="Saring berdasarkan kelas"
                        className="h-10 px-3 rounded-xl bg-white border border-[#e5ece9] text-[12.5px] text-gray-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 sm:w-[190px]"
                    >
                        <option value="">Semua kelas</option>
                        {kelasList.map(k => (
                            <option key={k.id_kelas} value={String(k.id_kelas)}>{k.nama}</option>
                        ))}
                    </select>
                    <button
                        type="button"
                        onClick={() => {
                            setExpandAll(v => !v);
                            setExpanded(null);
                        }}
                        aria-pressed={expandAll}
                        className="h-10 px-3 rounded-xl bg-white border border-[#e5ece9] text-[12px] font-semibold text-gray-700 hover:bg-[#eff5f2] transition-colors cursor-pointer shrink-0"
                    >
                        {expandAll ? 'Tutup semua kelas' : 'Buka semua kelas'}
                    </button>
                </div>
            )}

            {isAdmin && (
                <div className="grid grid-cols-3 gap-3 sm:gap-4 mb-5">
                    <div className="bg-[#eff6ff] border border-[#bfdbfe] rounded-2xl p-4">
                        <p className="m-0 text-[11.5px] font-semibold text-[#1d4ed8]">Sesi Mapel</p>
                        <p className="m-0 mt-1 text-[22px] sm:text-[24px] font-extrabold text-gray-900 tabular-nums leading-none">{list.length}</p>
                    </div>
                    <div className="bg-white border border-[#e5ece9] rounded-2xl p-4">
                        <p className="m-0 text-[11.5px] font-semibold text-gray-500">Total Kelas</p>
                        <p className="m-0 mt-1 text-[22px] sm:text-[24px] font-extrabold text-gray-900 tabular-nums leading-none">{totalKelas}</p>
                    </div>
                    <div className="bg-[#e3f2c1] border border-[#d5e8a9] rounded-2xl p-4">
                        <p className="m-0 text-[11.5px] font-semibold text-[#3d5a2a]">Total Token</p>
                        <p className="m-0 mt-1 text-[22px] sm:text-[24px] font-extrabold text-[#1a2e12] tabular-nums leading-none">{totalToken}</p>
                    </div>
                </div>
            )}

            <div className="bg-white border border-[#e5ece9] rounded-2xl overflow-hidden">
                {fetching ? (
                    <div className="p-14 text-center text-[13px] text-gray-500">Memuat sesi mapel...</div>
                ) : fetchError ? (
                    <div className="p-8 text-center">
                        <p className="m-0 mb-3 text-[13px] text-red-700">{fetchError}</p>
                        <button
                            type="button"
                            onClick={fetchList}
                            className="px-4 h-9 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[12px] font-semibold cursor-pointer"
                        >
                            Coba lagi
                        </button>
                    </div>
                ) : list.length === 0 ? (
                    <div className="p-14 text-center">
                        <p className="m-0 mb-1 text-[14px] font-bold text-gray-800">Belum ada sesi mapel</p>
                        <p className="m-0 mb-4 text-[12px] text-gray-500">
                            {isAdmin ? 'Belum ada guru yang membuat sesi mapel.' : 'Pilih mapel, isi link per kelas, lalu bagikan token ke peserta.'}
                        </p>
                        <button
                            type="button"
                            onClick={() => setCreateModal(true)}
                            className="h-10 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-[12px] font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5"
                        >
                            <Icon name="plus" size={13} />
                            Buat Sesi Mapel
                        </button>
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="p-14 text-center">
                        <p className="m-0 mb-1 text-[14px] font-bold text-gray-800">Tidak ada hasil</p>
                        <p className="m-0 text-[12px] text-gray-500">Ubah kata kunci pencarian atau saringan kelas.</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <div className="lg:hidden p-3 space-y-3">
                            {filtered.map(item => (
                                <div key={item.id_exam} className="border border-[#e5ece9] rounded-xl p-3.5">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <span className="block text-[13.5px] font-bold text-gray-900 break-words">{item.judul || 'Tanpa Judul'}</span>
                                            {isAdmin && (
                                                <span className="block mt-0.5 text-[11px] font-semibold text-[#1d4ed8] break-words">
                                                    Guru: {item.guru_name || '-'} {item.guru_instansi ? `(${item.guru_instansi})` : ''}
                                                </span>
                                            )}
                                        </div>
                                        <ActionDropdown
                                            item={item}
                                            isOwner={user?.id_user === item.id_user}
                                            onEdit={openEdit}
                                            onDelete={setDeleteTarget}
                                            onOpenLink={(url) => window.open(url, '_blank')}
                                            onCopyToken={copyToken}
                                            onExport={handleExport}
                                        />
                                    </div>

                                    <div className="mt-2">
                                        <LinkSummary links={item.links} />
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => toggleExpand(item.id_exam)}
                                        aria-expanded={isExpanded(item.id_exam)}
                                        className="mt-2.5 w-full py-2 rounded-lg bg-[#eff5f2] text-[11.5px] font-semibold text-gray-700 hover:bg-[#e5ece9] transition-colors cursor-pointer"
                                    >
                                        {isExpanded(item.id_exam) ? 'Sembunyikan kelas' : 'Lihat kelas & token'}
                                    </button>

                                    {isExpanded(item.id_exam) && (
                                        <div className="mt-2.5">
                                            <KelasList links={item.links} onShowQR={setQrData} />
                                        </div>
                                    )}

                                    <p className="m-0 mt-2.5 pt-2 border-t border-gray-100 text-[10.5px] text-gray-400 tabular-nums">
                                        Dibuat: {fmtDate(item.createAt)}
                                    </p>
                                </div>
                            ))}
                        </div>

                        <table className="hidden lg:table w-full border-collapse text-left">
                            <thead>
                                <tr className="bg-[#eff5f2] text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                                    <th className="py-3 px-5 w-12">No</th>
                                    <th className="py-3 px-4">Mata Pelajaran</th>
                                    {isAdmin && <th className="py-3 px-4 w-[170px]">Guru Pembuat</th>}
                                    <th className="py-3 px-4 w-[160px]">Kelas &amp; Token</th>
                                    <th className="py-3 px-4 w-[150px]">Dibuat</th>
                                    <th className="py-3 px-5 text-right w-16">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#f0f4f2] text-[12.5px]">
                                {filtered.map((item, idx) => (
                                    <Fragment key={item.id_exam}>
                                    <tr className="hover:bg-[#f8fbfa] transition-colors align-top">
                                        <td className="py-3.5 px-5 text-gray-400 font-semibold tabular-nums">{idx + 1}</td>
                                        <td className="py-3.5 px-4">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <span className="font-bold text-gray-900">{item.judul || 'Tanpa Judul'}</span>
                                                <button
                                                    type="button"
                                                    onClick={() => toggleExpand(item.id_exam)}
                                                    aria-expanded={isExpanded(item.id_exam)}
                                                    className="text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer inline-flex items-center gap-1"
                                                >
                                                    {isExpanded(item.id_exam) ? 'Tutup' : 'Lihat kelas'}
                                                    <Icon name="chevron" size={11} className={isExpanded(item.id_exam) ? 'rotate-180' : ''} />
                                                </button>
                                            </div>
                                        </td>
                                        {isAdmin && (
                                            <td className="py-3.5 px-4">
                                                <span className="block text-[12px] font-semibold text-gray-900">{item.guru_name || '-'}</span>
                                                <span className="block text-[11px] text-gray-500">{item.guru_instansi || '-'}</span>
                                            </td>
                                        )}
                                        <td className="py-3.5 px-4">
                                            <LinkSummary links={item.links} />
                                        </td>
                                        <td className="py-3.5 px-4 text-[11.5px] text-gray-500 tabular-nums">
                                            {fmtDate(item.createAt)}
                                        </td>
                                        <td className="py-3.5 px-5 text-right">
                                            <ActionDropdown
                                                item={item}
                                                isOwner={user?.id_user === item.id_user}
                                                onEdit={openEdit}
                                                onDelete={setDeleteTarget}
                                                onOpenLink={(url) => window.open(url, '_blank')}
                                                onCopyToken={copyToken}
                                                onExport={handleExport}
                                            />
                                        </td>
                                    </tr>
                                    {isExpanded(item.id_exam) && (
                                        <tr className="bg-[#f8fbfa]">
                                            <td colSpan={isAdmin ? 6 : 5} className="px-5 pb-4 pt-1">
                                                <KelasList links={item.links} onShowQR={setQrData} />
                                            </td>
                                        </tr>
                                    )}
                                    </Fragment>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
