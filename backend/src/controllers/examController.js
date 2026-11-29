import ExamModel from '../models/Exam.js';
import { buildXlsx } from '../lib/xlsx.js';

// Error dilempar ke setErrorHandler global di app.js
export const createExam = async (req, res) => {
    const data = { ...req.body, id_user: req.user.id_user };
    const result = await ExamModel.createExam(req.server, data);
    return res.status(result.status).send(result);
};

export const getAllExam = async (req, res) => {
    if (req.user.role === 'admin') {
        const result = await ExamModel.getAllExamForAdmin(req.server);
        return res.status(result.status).send(result);
    }

    const data = { id_user: req.user.id_user };
    const result = await ExamModel.getAllExam(req.server, data);
    return res.status(result.status).send(result);
};

export const getExamByToken = async (req, res) => {
    const result = await ExamModel.getExamByToken(req.server, req.params);
    return res.status(result.status).send(result);
};

export const updateExam = async (req, res) => {
    const data = { ...req.body, ...req.params, id_user: req.user.id_user };
    const result = await ExamModel.updateExam(req.server, data);
    return res.status(result.status).send(result);
};

export const deleteExam = async (req, res) => {
    const data = { ...req.params, id_user: req.user.id_user };
    const result = await ExamModel.deleteExam(req.server, data);
    return res.status(result.status).send(result);
};

const HEADERS = [
    'MAPEL', 'KELAS', 'JURUSAN', 'NAMA GURU', 'INSTANSI',
    'LINK SOAL', 'JUMLAH TOKEN', 'DAFTAR TOKEN', 'DIBUAT'
];
const WIDTHS = [22, 8, 18, 30, 20, 46, 13, 40, 18];

const splitKelas = (nama) => {
    const text = String(nama || '').trim();
    const match = text.match(/^(\S+)\s+(.+)$/);
    return match ? [match[1], match[2]] : ['', text];
};

const fmtDate = (value) => {
    if (!value) return '';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return String(value);
    return d.toLocaleString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};

export const exportExam = async (req, res) => {
    const { id_exam } = req.params;
    const result = await ExamModel.getForExport(req.server, {
        id_user: req.user.id_user,
        role: req.user.role,
        id_exam
    });

    if (id_exam && result.data.length === 0) {
        return res.status(404).send({ status: 404, message: 'Sesi mapel tidak ditemukan' });
    }

    const rows = [];
    for (const exam of result.data) {
        for (const link of exam.links || []) {
            const [tingkat, jurusan] = splitKelas(link.kelas_jurusan);
            const tokens = link.tokens || [];
            rows.push([
                exam.judul || '',
                tingkat,
                jurusan,
                exam.guru_name || '',
                exam.guru_instansi || '',
                link.link_form || '',
                tokens.length,
                tokens.join(', '),
                fmtDate(exam.createAt)
            ]);
        }
    }

    const buffer = buildXlsx({ sheetName: 'Rekap Token', headers: HEADERS, rows, widths: WIDTHS });
    const stamp = new Date().toISOString().slice(0, 10);
    const slug = id_exam
        ? (result.data[0].judul || 'sesi').replace(/[^\w\-]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase()
        : 'semua-sesi';
    const filename = `rekap-token-${slug}-${stamp}.xlsx`;

    res.header('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.header('Content-Disposition', `attachment; filename="${filename}"`);
    return res.send(buffer);
};
