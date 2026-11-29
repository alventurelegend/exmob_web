'use client'

import { Icon } from '@/components/icons';

const fieldClass = 'w-full h-10 px-3 rounded-xl bg-white border border-[#e5ece9] text-[12.5px] text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100';
const labelClass = 'block text-[11px] font-bold uppercase tracking-wider text-gray-500 mb-1';

// State satu baris kelas di modal sesi mapel: {id_kelas, link_form, token_count}.
// Token existing dipertahankan backend berdasarkan id_kelas, jadi tidak perlu ikut dikirim.
export const emptyLink = (id_kelas = '', token_count = 1) => ({
    id_kelas,
    link_form: '',
    token_count,
});

export const duplicatesKelas = (links) => {
    const ids = links.filter(l => l.id_kelas).map(l => Number(l.id_kelas));
    return ids.length !== new Set(ids).size;
};

// Mode "jumlah token sama": satu angka dipakai semua baris.
export const withUniformCount = (links, count) =>
    links.map(link => ({ ...link, token_count: count }));

// Dropdown mapel. Mapel yang sudah dihapus dari referensi tetap tampil sebagai opsi supaya tidak
// ter-reset diam-diam saat edit sesi lama.
export function MapelSelect({ value, mapelList, onChange, id = 'mapel', children }) {
    const legacy = value && !mapelList.some(m => m.nama === value) ? value : '';
    return (
        <div>
            <label htmlFor={id} className={labelClass}>Mata pelajaran</label>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <select
                    id={id}
                    value={value}
                    onChange={e => onChange(e.target.value)}
                    required
                    className={fieldClass}
                >
                    <option value="">Pilih mapel...</option>
                    {legacy && <option value={legacy}>{legacy} (tidak ada di daftar)</option>}
                    {mapelList.map(m => (
                        <option key={m.id_mapel} value={m.nama}>{m.nama}</option>
                    ))}
                </select>
                {children}
            </div>
        </div>
    );
}

// Checkbox + input angka global di samping dropdown mapel.
export function UniformTokenToggle({ checked, onToggle, count, onCountChange, id = 'uniform-token' }) {
    return (
        <div className="flex items-center gap-2 shrink-0 sm:pb-0">
            <label
                htmlFor={`${id}-check`}
                className="flex items-center gap-1.5 h-10 px-3 rounded-xl bg-[#eff5f2] border border-[#e5ece9] text-[11.5px] font-semibold text-gray-600 cursor-pointer whitespace-nowrap hover:bg-[#e5ece9] transition-colors"
            >
                <input
                    id={`${id}-check`}
                    type="checkbox"
                    checked={checked}
                    onChange={e => onToggle(e.target.checked)}
                    className="w-4 h-4 accent-blue-600 cursor-pointer"
                />
                <span>Token sama</span>
            </label>
            {checked && (
                <input
                    id={id}
                    type="number"
                    min={1}
                    max={20}
                    step={1}
                    value={count}
                    onChange={e => onCountChange(e.target.value)}
                    required
                    aria-label="Jumlah token untuk semua kelas"
                    title="Jumlah token untuk semua kelas"
                    className="w-[76px] h-10 px-2.5 rounded-xl bg-white border border-blue-300 text-[12.5px] font-semibold text-gray-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 tabular-nums shrink-0"
                />
            )}
        </div>
    );
}

// Baris: URL link + kelas-jurusan + jumlah token (disembunyikan bila uniform). Kelas dobel ditandai.
export function LinkRows({ links, kelasList, onChange, uniform = false, existingTokens = {} }) {
    const update = (index, patch) =>
        onChange(links.map((link, i) => (i === index ? { ...link, ...patch } : link)));

    const remove = (index) => onChange(links.filter((_, i) => i !== index));

    const usedElsewhere = (index, id) =>
        links.some((link, i) => i !== index && Number(link.id_kelas) === Number(id));

    const allUsed = kelasList.length > 0 && links.every(
        k => kelasList.some(l => Number(l.id_kelas) === Number(k.id_kelas))
    );

    // Token yang akan hilang permanen: jumlah lama lebih banyak dari jumlah baru.
    const lostTokens = (link) => {
        const lama = existingTokens[Number(link.id_kelas)] || 0;
        const baru = Math.min(20, Math.max(1, Number(link.token_count) || 1));
        return lama > baru ? lama - baru : 0;
    };

    return (
        <div className="space-y-3">
            {links.map((link, index) => {
                const dupe = link.id_kelas && usedElsewhere(index, link.id_kelas);
                const lost = uniform ? 0 : lostTokens(link);
                return (
                    <div key={index} className="bg-[#eff5f2] rounded-xl p-3 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                                Baris {index + 1}
                            </span>
                            <button
                                type="button"
                                onClick={() => remove(index)}
                                disabled={links.length === 1}
                                aria-label={`Hapus baris ${index + 1}`}
                                className={`inline-flex items-center gap-1 text-[11px] font-semibold rounded-lg px-2 py-1 transition-colors ${
                                    links.length === 1
                                        ? 'text-gray-300 cursor-not-allowed'
                                        : 'text-red-600 hover:bg-red-50 cursor-pointer'
                                }`}
                            >
                                <Icon name="trash" size={12} />
                                Hapus
                            </button>
                        </div>

                        <div>
                            <label htmlFor={`link-form-${index}`} className={labelClass}>Link formulir</label>
                            <input
                                id={`link-form-${index}`}
                                type="url"
                                value={link.link_form}
                                onChange={e => update(index, { link_form: e.target.value })}
                                required
                                placeholder="https://forms.gle/..."
                                className={`${fieldClass} font-mono`}
                            />
                        </div>

                        <div className={`grid grid-cols-1 gap-2.5 ${uniform ? '' : 'sm:grid-cols-[1fr_120px]'}`}>
                            <div>
                                <label htmlFor={`kelas-${index}`} className={labelClass}>Kelas - Jurusan</label>
                                <select
                                    id={`kelas-${index}`}
                                    value={link.id_kelas}
                                    onChange={e => update(index, { id_kelas: e.target.value })}
                                    required
                                    className={fieldClass}
                                >
                                    <option value="">Pilih kelas...</option>
                    {link.id_kelas && !kelasList.some(k => Number(k.id_kelas) === Number(link.id_kelas)) && (
                        <option value={link.id_kelas}>
                            {link.kelas_jurusan || `Kelas #${link.id_kelas}`} (tidak ada di daftar)
                        </option>
                    )}
                                    {kelasList.map(k => (
                                        <option
                                            key={k.id_kelas}
                                            value={k.id_kelas}
                                            disabled={usedElsewhere(index, k.id_kelas)}
                                        >
                                            {k.nama}{usedElsewhere(index, k.id_kelas) ? ' (sudah dipakai)' : ''}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            {!uniform && (
                                <div>
                                    <label htmlFor={`token-${index}`} className={labelClass}>Jumlah token</label>
                                    <input
                                        id={`token-${index}`}
                                        type="number"
                                        min={1}
                                        max={20}
                                        step={1}
                                        value={link.token_count}
                                        onChange={e => update(index, { token_count: e.target.value })}
                                        required
                                        className={fieldClass}
                                    />
                                </div>
                            )}
                        </div>

                        {dupe && (
                            <p className="m-0 text-[11px] font-semibold text-red-600">
                                Kelas ini sudah dipakai baris lain. Pilih kelas berbeda.
                            </p>
                        )}

                        {lost > 0 && (
                            <p className="m-0 text-[11px] font-semibold text-amber-700">
                                {lost} token lama untuk kelas ini akan dihapus permanen.
                            </p>
                        )}
                    </div>
                );
            })}

            <button
                type="button"
                onClick={() => {
                    const nextFree = kelasList.find(
                        k => !links.some(l => Number(l.id_kelas) === k.id_kelas)
                    );
                    onChange([...links, emptyLink(nextFree ? nextFree.id_kelas : '')]);
                }}
                disabled={allUsed}
                className="w-full py-2.5 rounded-xl bg-white border border-dashed border-gray-300 text-blue-700 text-[12px] font-semibold hover:bg-blue-50 hover:border-blue-300 transition-colors cursor-pointer disabled:text-gray-400 disabled:hover:bg-white disabled:border-[#e5ece9] disabled:cursor-not-allowed inline-flex items-center justify-center gap-1.5"
            >
                <Icon name="plus" size={13} />
                Tambah Kelas/Jurusan
            </button>
        </div>
    );
}
