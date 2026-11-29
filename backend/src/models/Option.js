// Referensi mapel & kelas-jurusan. Dipakai dropdown form ruang ujian.
const toItem = (row, idKey) => ({ [idKey]: row[idKey], nama: row.nama });

// Hitung berapa sesi mapel yang memakai sebuah mapel (berdasarkan judul) atau kelas-jurusan (berdasarkan id).
const countUsage = async (fastify, table, nama, id) => {
    const [rows] = await fastify.mysql.query('SELECT judul, links FROM exam');
    let count = 0;
    for (const row of rows) {
        if (table === 'mapel') {
            if (row.judul === nama) count++;
            continue;
        }
        const links = typeof row.links === 'string' ? JSON.parse(row.links) : row.links;
        if ((links || []).some(link => Number(link.id_kelas) === id)) count++;
    }
    return count;
};

const insertRef = async (fastify, table, idKey, nama) => {
    const value = typeof nama === 'string' ? nama.trim() : '';
    if (!value) {
        return { status: 400, message: 'Nama wajib diisi' };
    }

    const [existing] = await fastify.mysql.query(
        `SELECT ${idKey} FROM ${table} WHERE nama = ?`,
        [value]
    );
    if (existing.length > 0) {
        return { status: 400, message: 'Nama sudah ada' };
    }

    const [result] = await fastify.mysql.query(
        `INSERT INTO ${table} (nama) VALUES (?)`,
        [value]
    );
    return {
        status: 200,
        message: 'Data ditambahkan',
        data: { [idKey]: result.insertId, nama: value }
    };
};

const deleteRef = async (fastify, table, idKey, id) => {
    const [rows] = await fastify.mysql.query(`SELECT nama FROM ${table} WHERE ${idKey} = ?`, [Number(id)]);
    if (rows.length === 0) {
        return { status: 404, message: 'Data tidak ditemukan' };
    }

    const dipakai = await countUsage(fastify, table, rows[0].nama, Number(id));
    if (dipakai > 0) {
        return { status: 400, message: `Masih dipakai di ${dipakai} sesi mapel. Ubah sesi tersebut dulu.` };
    }

    await fastify.mysql.query(`DELETE FROM ${table} WHERE ${idKey} = ?`, [Number(id)]);
    return { status: 200, message: 'Data dihapus' };
};

const OptionModel = {
    getAll: async (fastify) => {
        const [mapel] = await fastify.mysql.query('SELECT id_mapel, nama FROM mapel ORDER BY nama');
        const [kelas] = await fastify.mysql.query('SELECT id_kelas, nama FROM kelas_jurusan ORDER BY nama');
        const [usage] = await fastify.mysql.query('SELECT judul, links FROM exam');
        const judulCount = new Map();
        const kelasCount = new Map();
        for (const row of usage) {
            judulCount.set(row.judul, (judulCount.get(row.judul) || 0) + 1);
            const links = typeof row.links === 'string' ? JSON.parse(row.links) : row.links;
            for (const link of links || []) {
                const key = Number(link.id_kelas);
                kelasCount.set(key, (kelasCount.get(key) || 0) + 1);
            }
        }

        return {
            status: 200,
            message: 'Options retrieved successfully',
            data: {
                mapel: mapel.map(row => ({ ...toItem(row, 'id_mapel'), dipakai: judulCount.get(row.nama) || 0 })),
                kelas: kelas.map(row => ({ ...toItem(row, 'id_kelas'), dipakai: kelasCount.get(Number(row.id_kelas)) || 0 }))
            }
        };
    },

    createMapel: (fastify, nama) => insertRef(fastify, 'mapel', 'id_mapel', nama),
    deleteMapel: (fastify, id) => deleteRef(fastify, 'mapel', 'id_mapel', id),
    createKelas: (fastify, nama) => insertRef(fastify, 'kelas_jurusan', 'id_kelas', nama),
    deleteKelas: (fastify, id) => deleteRef(fastify, 'kelas_jurusan', 'id_kelas', id)
};

export default OptionModel;
