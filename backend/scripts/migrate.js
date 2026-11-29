// Migrasi tabel exam lama -> skema links JSON multi-token.
// Jalankan dari folder backend:  npm run migrate:dry  lalu  npm run migrate
//
// Skema lama:  exam(id_exam, id_user, judul, token, link_form, createAt)
// Skema baru:  exam(id_exam, id_user, judul, links JSON, createAt)
//              links = [{ id_kelas, kelas_jurusan, link_form, tokens: [string] }]
//
// Skrip ini TIDAK menghapus data: tabel lama disimpan sebagai exam_legacy_<timestamp>.
import mysql from 'mysql2/promise';
import { config } from '../src/config/index.js';

const DRY = process.argv.includes('--dry-run');
const KELAS_ARG = process.argv.find(a => a.startsWith('--kelas='));
const KELAS_ID_ARG = KELAS_ARG ? Number(KELAS_ARG.split('=')[1]) : null;
const FALLBACK_KELAS = 'Kelas Tanpa Jurusan';

const log = (...a) => console.log(DRY ? '[DRY]' : '[MIGRASI]', ...a);

const createExamTable = (name) => `
CREATE TABLE IF NOT EXISTS ${name} (
    id_exam INT AUTO_INCREMENT PRIMARY KEY,
    id_user INT NOT NULL,
    judul VARCHAR(255) NOT NULL,
    links JSON NOT NULL,
    createAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_user) REFERENCES user(id_user) ON DELETE CASCADE
)`;

async function tableExists(db, name) {
    const [rows] = await db.query('SHOW TABLES LIKE ?', [name]);
    return rows.length > 0;
}

async function resolveFallbackKelas(db) {
    if (KELAS_ID_ARG !== null) {
        const [rows] = await db.query('SELECT id_kelas, nama FROM kelas_jurusan WHERE id_kelas = ?', [KELAS_ID_ARG]);
        if (rows.length === 0) throw new Error(`id_kelas ${KELAS_ID_ARG} tidak ada di tabel kelas_jurusan`);
        return rows[0];
    }
    const [rows] = await db.query('SELECT id_kelas, nama FROM kelas_jurusan WHERE nama = ?', [FALLBACK_KELAS]);
    if (rows.length > 0) return rows[0];
    if (DRY) return { id_kelas: null, nama: FALLBACK_KELAS };
    await db.query('INSERT INTO kelas_jurusan (nama) VALUES (?)', [FALLBACK_KELAS]);
    const [created] = await db.query('SELECT id_kelas, nama FROM kelas_jurusan WHERE nama = ?', [FALLBACK_KELAS]);
    log(`Kelas fallback "${FALLBACK_KELAS}" dibuat (id ${created[0].id_kelas})`);
    return created[0];
}

async function migrate() {
    const db = await mysql.createConnection(config.mysql.connectionString);
    try {
        if (!(await tableExists(db, 'user'))) {
            throw new Error('Tabel user belum ada. Jalankan backend sekali agar skema dasar dibuat.');
        }
        if (!(await tableExists(db, 'kelas_jurusan'))) {
            throw new Error('Tabel kelas_jurusan belum ada. Jalankan backend sekali agar seed referensi dibuat.');
        }
        if (!(await tableExists(db, 'exam'))) {
            log('Tabel exam belum ada. Tidak ada yang dimigrasi; backend akan membuatnya saat start.');
            return;
        }

        const [cols] = await db.query('SHOW COLUMNS FROM exam');
        const names = cols.map(c => c.Field);
        const isLegacySingleLink = names.includes('link_form') && names.includes('token');
        const hasLinks = names.includes('links');

        if (!isLegacySingleLink && hasLinks) {
            const [rows] = await db.query('SELECT links FROM exam LIMIT 1');
            if (rows.length === 0) {
                log('Tabel exam sudah skema baru dan kosong. Tidak ada yang dimigrasi.');
                return;
            }
            const links = typeof rows[0].links === 'string' ? JSON.parse(rows[0].links) : rows[0].links;
            const first = Array.isArray(links) ? links[0] : null;
            const legacyShape = first && ('is_backup' in first || 'label' in first || !('tokens' in first));
            if (!legacyShape) {
                log('Tabel exam sudah skema baru (links multi-token). Tidak ada yang dimigrasi.');
                return;
            }
            throw new Error(
                'Tabel exam memakai skema links lama (label/is_backup). ' +
                'Migrasi otomatis untuk bentuk ini tidak didukung karena tidak ada jumlah token per baris. ' +
                'Backup dulu, lalu ubah manual atau hubungi maintainer.'
            );
        }

        if (!isLegacySingleLink) {
            throw new Error('Kolom tabel exam tidak dikenali: ' + names.join(', '));
        }

        const [legacyRows] = await db.query(
            'SELECT id_exam, id_user, judul, token, link_form, createAt FROM exam ORDER BY id_exam'
        );
        log(`${legacyRows.length} baris skema lama ditemukan`);

        const kelas = await resolveFallbackKelas(db);
        log(`Semua baris dipetakan ke kelas: ${kelas.nama}${kelas.id_kelas ? ` (id ${kelas.id_kelas})` : ''}`);
        log('Ganti kelas per baris setelah migrasi lewat menu "Lihat kelas" -> Edit Sesi Mapel.');

        const migrated = legacyRows.map(row => ({
            id_exam: row.id_exam,
            id_user: row.id_user,
            judul: row.judul,
            createAt: row.createAt,
            links: JSON.stringify([{
                id_kelas: kelas.id_kelas,
                kelas_jurusan: kelas.nama,
                link_form: row.link_form || '',
                tokens: row.token ? [row.token] : []
            }])
        }));

        if (DRY) {
            for (const row of migrated.slice(0, 5)) {
                log(`  #${row.id_exam} "${row.judul}" -> ${row.links}`);
            }
            if (migrated.length > 5) log(`  ... dan ${migrated.length - 5} baris lain`);
            log('Dry run selesai. Tidak ada perubahan pada database.');
            return;
        }

        await db.query('DROP TABLE IF EXISTS exam_migrated');
        await db.query(createExamTable('exam_migrated'));

        for (const row of migrated) {
            await db.query(
                'INSERT INTO exam_migrated (id_exam, id_user, judul, links, createAt) VALUES (?, ?, ?, ?, ?)',
                [row.id_exam, row.id_user, row.judul, row.links, row.createAt]
            );
        }

        const [[{ n: newCount }]] = await db.query('SELECT COUNT(*) AS n FROM exam_migrated');
        if (newCount !== legacyRows.length) {
            throw new Error(`Jumlah baris tidak cocok (${newCount} vs ${legacyRows.length}). Tabel exam lama tidak diubah.`);
        }

        const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
        const backup = `exam_legacy_${stamp}`;
        await db.query(`CREATE TABLE ${backup} AS SELECT * FROM exam`);
        await db.query(`RENAME TABLE exam TO exam_old_swap, exam_migrated TO exam`);
        await db.query(`RENAME TABLE exam_old_swap TO ${backup}`);

        log(`${newCount} baris dimigrasi.`);
        log(`Backup tabel lama: ${backup} (hapus manual setelah yakin).`);
        log('Selesai.');
    } finally {
        await db.end();
    }
}

migrate().catch(err => {
    console.error('[MIGRASI] GAGAL:', err.message);
    process.exit(1);
});
