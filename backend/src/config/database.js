import { config } from './index.js';

const CREATE_USER_TABLE = `
CREATE TABLE IF NOT EXISTS user (
    id_user INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(255) NOT NULL,
    instansi VARCHAR(255) NOT NULL,
    username VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('admin', 'guru') NOT NULL DEFAULT 'guru'
);
`;

const CREATE_MAPEL_TABLE = `
CREATE TABLE IF NOT EXISTS mapel (
    id_mapel INT AUTO_INCREMENT PRIMARY KEY,
    nama VARCHAR(100) NOT NULL UNIQUE
);
`;

const CREATE_KELAS_TABLE = `
CREATE TABLE IF NOT EXISTS kelas_jurusan (
    id_kelas INT AUTO_INCREMENT PRIMARY KEY,
    nama VARCHAR(50) NOT NULL UNIQUE
);
`;

// links: JSON array [{id_kelas, kelas_jurusan, link_form, tokens: [string]}]
// ponytail: DROP dijalankan saat bentuk data lama terdeteksi; hapus blok ini setelah semua DB termigrasi.
const CREATE_EXAM_TABLE = `
CREATE TABLE IF NOT EXISTS exam (
    id_exam INT AUTO_INCREMENT PRIMARY KEY,
    id_user INT NOT NULL,
    judul VARCHAR(255) NOT NULL,
    links JSON NOT NULL,
    createAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_user) REFERENCES user(id_user) ON DELETE CASCADE
);
`;

const MAPEL_SEED = [
    'Bahasa Indonesia', 'Matematika', 'Bahasa Inggris',
    'Fisika', 'Kimia', 'Biologi', 'Informatika'
];

const KELAS_SEED = [
    '10 TP', '10 TKJ', '10 RPL',
    '11 TP', '11 TKJ', '11 RPL',
    '12 TP', '12 TKJ', '12 RPL'
];

export async function initDatabase(fastify) {
    await fastify.mysql.query(CREATE_USER_TABLE);
    await fastify.mysql.query(CREATE_MAPEL_TABLE);
    await fastify.mysql.query(CREATE_KELAS_TABLE);

    // Tabel exam lama (format link tunggal atau links berlabel/is_backup) dipindahkan, bukan dihapus.
    const [examTable] = await fastify.mysql.query("SHOW TABLES LIKE 'exam'");
    if (examTable.length > 0) {
        const [examCols] = await fastify.mysql.query("SHOW COLUMNS FROM exam LIKE 'link_form'");
        let isLegacy = examCols.length > 0;

        if (!isLegacy) {
            const [rows] = await fastify.mysql.query('SELECT links FROM exam LIMIT 1');
            if (rows.length > 0) {
                let links = rows[0].links;
                if (typeof links === 'string') {
                    try {
                        links = JSON.parse(links);
                    } catch {
                        links = [];
                    }
                }
                isLegacy = Array.isArray(links) && links.length > 0 &&
                    ('is_backup' in links[0] || 'label' in links[0] || !('tokens' in links[0]));
            }
        }

        if (isLegacy) {
            const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
            const backup = `exam_legacy_${stamp}`;
            await fastify.mysql.query(`RENAME TABLE exam TO ${backup}`);
            console.log(`[MIGRASI] Tabel exam skema lama dipindah ke ${backup} (data tidak dihapus)`);
        }
    }
    await fastify.mysql.query(CREATE_EXAM_TABLE);

    const [columns] = await fastify.mysql.query(
        "SHOW COLUMNS FROM user LIKE 'role'"
    );
    if (columns.length === 0) {
        await fastify.mysql.query(
            "ALTER TABLE user ADD COLUMN role ENUM('admin', 'guru') NOT NULL DEFAULT 'guru'"
        );
    }

    // Seed referensi hanya jika tabel kosong
    const [mapelCount] = await fastify.mysql.query('SELECT COUNT(*) AS n FROM mapel');
    if (mapelCount[0].n === 0) {
        await fastify.mysql.query(
            `INSERT INTO mapel (nama) VALUES ${MAPEL_SEED.map(() => '(?)').join(', ')}`,
            MAPEL_SEED
        );
        console.log('[SEED] Daftar mapel awal dibuat');
    }

    const [kelasCount] = await fastify.mysql.query('SELECT COUNT(*) AS n FROM kelas_jurusan');
    if (kelasCount[0].n === 0) {
        await fastify.mysql.query(
            `INSERT INTO kelas_jurusan (nama) VALUES ${KELAS_SEED.map(() => '(?)').join(', ')}`,
            KELAS_SEED
        );
        console.log('[SEED] Daftar kelas-jurusan awal dibuat');
    }

    // Seed Akun Admin Default jika belum ada admin
    const [existingAdmin] = await fastify.mysql.query(
        "SELECT id_user FROM user WHERE role = 'admin' LIMIT 1"
    );
    if (existingAdmin.length === 0) {
        const adminUsername = config.adminSeed?.username || 'admin';
        const [userWithSameUsername] = await fastify.mysql.query(
            "SELECT id_user FROM user WHERE username = ?",
            [adminUsername]
        );

        if (userWithSameUsername.length > 0) {
            await fastify.mysql.query(
                "UPDATE user SET role = 'admin' WHERE id_user = ?",
                [userWithSameUsername[0].id_user]
            );
            console.log(`[SEED] Role user '${adminUsername}' berhasil diubah menjadi admin.`);
        } else {
            await fastify.mysql.query(
                "INSERT INTO user (full_name, instansi, username, password, role) VALUES (?, ?, ?, ?, 'admin')",
                [
                    config.adminSeed?.fullName || 'Administrator',
                    config.adminSeed?.instansi || 'Pusat',
                    adminUsername,
                    config.adminSeed?.password || 'admin123'
                ]
            );
            console.log(`[SEED] Akun admin default berhasil dibuat (username: ${adminUsername})`);
        }
    }

    console.log('Database ready to use');
}
