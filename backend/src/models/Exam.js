import CryptoJS from 'crypto-js';
import { randomBytes } from 'node:crypto';
import { config } from '../config/index.js';

const MAX_TOKEN_PER_LINK = 20;

const generateExamToken = () =>
    randomBytes(4).toString('hex').slice(0, 6).toUpperCase();

const isHttpUrl = (value) =>
    typeof value === 'string' && /^https?:\/\/\S+$/i.test(value.trim());

const toInt = (value) => {
    const n = Number(value);
    return Number.isInteger(n) ? n : null;
};

// Validasi input links: {id_kelas, link_form, token_count}. Mengembalikan { error } atau { links }.
const normalizeLinks = (links) => {
    if (!Array.isArray(links) || links.length === 0) {
        return { error: 'Minimal satu kelas-jurusan wajib diisi' };
    }

    const seen = new Set();
    const result = [];
    for (let i = 0; i < links.length; i++) {
        const item = links[i] || {};
        const idKelas = toInt(item.id_kelas);
        if (!idKelas) {
            return { error: `Baris ke-${i + 1}: kelas-jurusan wajib dipilih` };
        }
        if (seen.has(idKelas)) {
            return { error: `Baris ke-${i + 1}: kelas-jurusan yang sama dipilih lebih dari sekali` };
        }
        seen.add(idKelas);

        if (!isHttpUrl(item.link_form)) {
            return { error: `Baris ke-${i + 1}: link harus diawali http:// atau https://` };
        }

        const tokenCount = item.token_count === undefined ? 1 : toInt(item.token_count);
        if (tokenCount === null || tokenCount < 1 || tokenCount > MAX_TOKEN_PER_LINK) {
            return { error: `Baris ke-${i + 1}: jumlah token harus 1 sampai ${MAX_TOKEN_PER_LINK}` };
        }

        result.push({
            id_kelas: idKelas,
            link_form: item.link_form.trim(),
            token_count: tokenCount
        });
    }
    return { links: result };
};

// Ganti id_kelas menjadi nama kelas dari tabel referensi. Mengembalikan { error } atau { links }.
const resolveKelasNames = async (fastify, links) => {
    const [rows] = await fastify.mysql.query('SELECT id_kelas, nama FROM kelas_jurusan');
    const names = new Map(rows.map((row) => [row.id_kelas, row.nama]));

    const result = [];
    for (let i = 0; i < links.length; i++) {
        const nama = names.get(links[i].id_kelas);
        if (!nama) {
            return { error: `Baris ke-${i + 1}: kelas-jurusan tidak ditemukan, pilih dari daftar` };
        }
        result.push({
            id_kelas: links[i].id_kelas,
            kelas_jurusan: nama,
            link_form: links[i].link_form,
            token_count: links[i].token_count
        });
    }
    return { links: result };
};

const encryptLinkForm = (text) => {
    if (!text) return text;
    const secret = config.jwt.secret || '';
    const key = CryptoJS.enc.Utf8.parse(secret.slice(0, 32).padEnd(32, '0'));
    const iv = CryptoJS.enc.Utf8.parse(secret.slice(0, 16).padEnd(16, '0'));

    return CryptoJS.AES.encrypt(text, key, {
        iv: iv,
        mode: CryptoJS.mode.CBC,
        padding: CryptoJS.pad.Pkcs7
    }).toString();
};

const parseLinks = (row) => {
    const links = typeof row.links === 'string' ? JSON.parse(row.links) : row.links;
    return { ...row, links: Array.isArray(links) ? links : [] };
};

const collectTokens = async (fastify) => {
    const [rows] = await fastify.mysql.query('SELECT links FROM exam');
    const tokens = new Set();
    for (const row of rows) {
        const links = typeof row.links === 'string' ? JSON.parse(row.links) : row.links;
        for (const link of links || []) {
            for (const token of link.tokens || []) tokens.add(token);
        }
    }
    return tokens;
};

const newToken = (usedTokens) => {
    let token;
    let attempts = 0;
    do {
        token = generateExamToken();
        attempts++;
    } while (usedTokens.has(token) && attempts < 5);
    usedTokens.add(token);
    return token;
};

// Gabungkan baris baru dengan token existing: token lama dipertahankan, jumlah disesuaikan token_count.
const mergeTokens = (existingTokens = [], tokenCount, usedTokens) => {
    const kept = existingTokens.slice(0, tokenCount);
    for (const token of kept) usedTokens.add(token);
    while (kept.length < tokenCount) kept.push(newToken(usedTokens));
    return kept;
};

const toOutput = (links) =>
    links.map((link) => ({
        id_kelas: link.id_kelas,
        kelas_jurusan: link.kelas_jurusan,
        link_form: link.link_form,
        tokens: link.tokens
    }));

const ExamModel = {
    createExam: async (fastify, data) => {
        const { id_user, judul } = data;

        if (!judul || judul.trim() === '') {
            return { status: 400, message: 'Mapel wajib dipilih' };
        }

        const normalized = normalizeLinks(data.links);
        if (normalized.error) {
            return { status: 400, message: normalized.error };
        }

        const resolved = await resolveKelasNames(fastify, normalized.links);
        if (resolved.error) {
            return { status: 400, message: resolved.error };
        }

        const usedTokens = await collectTokens(fastify);
        const links = resolved.links.map((link) => ({
            id_kelas: link.id_kelas,
            kelas_jurusan: link.kelas_jurusan,
            link_form: link.link_form,
            tokens: mergeTokens([], link.token_count, usedTokens)
        }));

        const [result] = await fastify.mysql.query(
            'INSERT INTO exam (id_user, judul, links) VALUES (?, ?, ?)',
            [id_user, judul.trim(), JSON.stringify(links)]
        );

        return {
            status: 200,
            message: 'Exam created successfully',
            data: {
                id_exam: result.insertId,
                id_user,
                judul: judul.trim(),
                links: toOutput(links)
            }
        };
    },

    getAllExam: async (fastify, data) => {
        const { id_user } = data;

        const [rows] = await fastify.mysql.query(
            'SELECT * FROM exam WHERE id_user = ?',
            [id_user]
        );

        return {
            status: 200,
            message: 'Exam retrieved successfully',
            data: rows.map(parseLinks)
        };
    },

    getExamByToken: async (fastify, data) => {
        const { token } = data;

        const [rows] = await fastify.mysql.query(
            `SELECT e.id_exam, e.id_user, e.judul, e.links, e.createAt,
                    u.full_name AS guru_name, u.instansi AS guru_instansi
             FROM exam e
             JOIN user u ON e.id_user = u.id_user`
        );

        for (const row of rows) {
            const links = typeof row.links === 'string' ? JSON.parse(row.links) : row.links;
            const match = (links || []).find((link) => (link.tokens || []).includes(token));
            if (match) {
                return {
                    status: 200,
                    message: 'Exam retrieved successfully',
                    data: {
                        id_exam: row.id_exam,
                        id_user: row.id_user,
                        judul: row.judul,
                        token,
                        kelas_jurusan: match.kelas_jurusan,
                        link_form: encryptLinkForm(match.link_form),
                        createAt: row.createAt,
                        guru_name: row.guru_name,
                        guru_instansi: row.guru_instansi
                    }
                };
            }
        }

        return { status: 404, message: 'Token tidak ditemukan' };
    },

    updateExam: async (fastify, data) => {
        const { id_exam, judul, links, id_user } = data;

        if (!judul || judul.trim() === '') {
            return { status: 400, message: 'Mapel wajib dipilih' };
        }

        const normalized = normalizeLinks(links);
        if (normalized.error) {
            return { status: 400, message: normalized.error };
        }

        const resolved = await resolveKelasNames(fastify, normalized.links);
        if (resolved.error) {
            return { status: 400, message: resolved.error };
        }

        const [existingRows] = await fastify.mysql.query(
            'SELECT links FROM exam WHERE id_exam = ? AND id_user = ?',
            [id_exam, id_user]
        );
        if (existingRows.length === 0) {
            return {
                status: 404,
                message: 'Ujian tidak ditemukan atau Anda tidak memiliki izin untuk mengubahnya'
            };
        }

        const existingByKelas = new Map(
            parseLinks(existingRows[0]).links.map((link) => [link.id_kelas, link.tokens || []])
        );
        const usedTokens = await collectTokens(fastify);

        const merged = resolved.links.map((link) => ({
            id_kelas: link.id_kelas,
            kelas_jurusan: link.kelas_jurusan,
            link_form: link.link_form,
            tokens: mergeTokens(
                existingByKelas.get(link.id_kelas) || [],
                link.token_count,
                usedTokens
            )
        }));

        const [result] = await fastify.mysql.query(
            'UPDATE exam SET judul = ?, links = ? WHERE id_exam = ? AND id_user = ?',
            [judul.trim(), JSON.stringify(merged), id_exam, id_user]
        );

        if (result.affectedRows === 0) {
            return {
                status: 404,
                message: 'Ujian tidak ditemukan atau Anda tidak memiliki izin untuk mengubahnya'
            };
        }

        return {
            status: 200,
            message: 'Exam updated successfully',
            data: { id_exam: Number(id_exam), judul: judul.trim(), links: toOutput(merged) }
        };
    },

    deleteExam: async (fastify, data) => {
        const { id_exam, id_user } = data;

        const [rows] = await fastify.mysql.query(
            'DELETE FROM exam WHERE id_exam = ? AND id_user = ?',
            [id_exam, id_user]
        );

        if (rows.affectedRows === 0) {
            return {
                status: 404,
                message: 'Ujian tidak ditemukan atau Anda tidak memiliki izin untuk menghapusnya'
            };
        }

        return {
            status: 200,
            message: 'Exam deleted successfully',
            data: rows
        };
    },

    // Data mentah untuk ekspor: guru hanya mendapat sesinya sendiri, admin semua.
    getForExport: async (fastify, { id_user, role, id_exam }) => {
        const where = [];
        const params = [];
        if (role !== 'admin') {
            where.push('e.id_user = ?');
            params.push(id_user);
        }
        if (id_exam) {
            where.push('e.id_exam = ?');
            params.push(Number(id_exam));
        }

        const [rows] = await fastify.mysql.query(
            `SELECT e.id_exam, e.judul, e.links, e.createAt,
                    u.full_name AS guru_name, u.instansi AS guru_instansi
             FROM exam e
             JOIN user u ON e.id_user = u.id_user
             ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
             ORDER BY e.judul, e.id_exam`,
            params
        );

        return { status: 200, data: rows.map(parseLinks) };
    },

    getAllExamForAdmin: async (fastify) => {
        const [rows] = await fastify.mysql.query(
            `SELECT e.id_exam, e.id_user, e.judul, e.links, e.createAt,
                    u.full_name AS guru_name, u.instansi AS guru_instansi
             FROM exam e
             JOIN user u ON e.id_user = u.id_user
             ORDER BY e.createAt DESC`
        );

        return {
            status: 200,
            message: 'Exam retrieved successfully',
            data: rows.map(parseLinks)
        };
    }
};

export default ExamModel;
