import { register, login } from '../controllers/authController.js';
import { verifyToken, verifyAdmin } from '../middlewares/authMiddleware.js';
import {
    createExam,
    getAllExam,
    getExamByToken,
    updateExam,
    deleteExam,
    exportExam
} from '../controllers/examController.js';
import {
    getOptions,
    createMapel,
    deleteMapel,
    createKelas,
    deleteKelas
} from '../controllers/optionController.js';

const genericResponse = {
    type: 'object',
    properties: {
        status: { type: 'number' },
        message: { type: 'string' }
    }
};

const loginSuccessResponse = {
    type: 'object',
    properties: {
        status: { type: 'number' },
        message: { type: 'string' },
        data: {
            type: 'object',
            properties: {
                token: { type: 'string' },
                user: {
                    type: 'object',
                    properties: {
                        id_user: { type: 'number' },
                        full_name: { type: 'string' },
                        instansi: { type: 'string' },
                        username: { type: 'string' },
                        role: { type: 'string' }
                    }
                }
            }
        }
    }
};

const examLinkDetail = {
    type: 'object',
    properties: {
        id_kelas: { type: 'number' },
        kelas_jurusan: { type: 'string' },
        link_form: { type: 'string' },
        tokens: { type: 'array', items: { type: 'string' } }
    }
};

const createExamBody = {
    type: 'object',
    required: ['judul', 'links'],
    properties: {
        judul: { type: 'string' },
        links: {
            type: 'array',
            minItems: 1,
            items: {
                type: 'object',
                required: ['id_kelas', 'link_form'],
                properties: {
                    id_kelas: { type: 'number' },
                    link_form: { type: 'string' },
                    token_count: { type: 'number', minimum: 1, maximum: 20 }
                }
            }
        }
    }
};

const createExamSuccessResponse = {
    type: 'object',
    properties: {
        status: { type: 'number' },
        message: { type: 'string' },
        data: {
            type: 'object',
            properties: {
                id_exam: { type: 'number' },
                judul: { type: 'string' },
                links: { type: 'array', items: examLinkDetail }
            }
        }
    }
};

const getAllExamSuccessResponse = {
    type: 'object',
    properties: {
        status: { type: 'number' },
        message: { type: 'string' },
        data: {
            type: 'array',
            items: {
                type: 'object',
                properties: {
                    id_exam: { type: 'number' },
                    id_user: { type: 'number' },
                    guru_name: { type: 'string' },
                    guru_instansi: { type: 'string' },
                    judul: { type: 'string' },
                    links: { type: 'array', items: examLinkDetail },
                    createAt: { type: 'string', format: 'date-time' }
                }
            }
        }
    }
};

const examDetailSuccessResponse = {
    type: 'object',
    properties: {
        status: { type: 'number' },
        message: { type: 'string' },
        data: {
            type: 'object',
            properties: {
                id_exam: { type: 'number' },
                id_user: { type: 'number' },
                judul: { type: 'string' },
                token: { type: 'string' },
                kelas_jurusan: { type: 'string' },
                link_form: { type: 'string' },
                createAt: { type: 'string', format: 'date-time' },
                guru_name: { type: 'string' },
                guru_instansi: { type: 'string' }
            }
        }
    }
};

const optionsSuccessResponse = {
    type: 'object',
    properties: {
        status: { type: 'number' },
        message: { type: 'string' },
        data: {
            type: 'object',
            properties: {
                mapel: {
                    type: 'array',
                    items: {
                        type: 'object',
                        properties: {
                            id_mapel: { type: 'number' },
                            nama: { type: 'string' },
                            dipakai: { type: 'number' }
                        }
                    }
                },
                kelas: {
                    type: 'array',
                    items: {
                        type: 'object',
                        properties: {
                            id_kelas: { type: 'number' },
                            nama: { type: 'string' },
                            dipakai: { type: 'number' }
                        }
                    }
                }
            }
        }
    }
};

const refBody = {
    type: 'object',
    required: ['nama'],
    properties: {
        nama: { type: 'string', minLength: 1, maxLength: 100 }
    }
};

const refCreateSuccessResponse = {
    type: 'object',
    properties: {
        status: { type: 'number' },
        message: { type: 'string' },
        data: {
            type: 'object',
            additionalProperties: true,
            properties: {
                id_mapel: { type: 'number' },
                id_kelas: { type: 'number' },
                nama: { type: 'string' }
            }
        }
    }
};

export default function routes(fastify, options, done) {
    fastify.get('/api', {
        schema: {
            description: 'Mengecek status API',
            tags: ['System'],
            response: {
                200: genericResponse
            }
        }
    }, (req, res) => {
        res.status(200).send({
            status: 200,
            message: 'Api Is Running'
        });
    });

    fastify.post('/api/register', {
        onRequest: [verifyToken, verifyAdmin],
        schema: {
            description: 'Mendaftar akun guru oleh admin',
            security: [{ bearerAuth: [] }],
            tags: ['Admin / Guru management'],
            body: {
                type: 'object',
                required: ['full_name', 'instansi', 'username', 'password'],
                properties: {
                    full_name: { type: 'string' },
                    instansi: { type: 'string' },
                    username: { type: 'string' },
                    password: { type: 'string' }
                }
            },
            response: {
                200: genericResponse,
                400: genericResponse,
                500: genericResponse
            }
        }
    }, register);

    fastify.post('/api/login', {
        schema: {
            description: 'Login ke dalam sistem',
            tags: ['Auth'],
            body: {
                type: 'object',
                required: ['username', 'password'],
                properties: {
                    username: { type: 'string' },
                    password: { type: 'string' }
                }
            },
            response: {
                200: loginSuccessResponse,
                400: genericResponse,
                500: genericResponse
            }
        }
    }, login);

    fastify.get('/api/options', {
        onRequest: [verifyToken],
        schema: {
            description: 'Daftar mapel dan kelas-jurusan untuk dropdown form ruang ujian',
            tags: ['Referensi'],
            security: [{ bearerAuth: [] }],
            response: {
                200: optionsSuccessResponse,
                401: genericResponse,
                500: genericResponse
            }
        }
    }, getOptions);

    fastify.post('/api/mapel', {
        onRequest: [verifyToken, verifyAdmin],
        schema: {
            description: 'Menambah mapel baru (admin)',
            security: [{ bearerAuth: [] }],
            tags: ['Referensi'],
            body: refBody,
            response: {
                200: refCreateSuccessResponse,
                400: genericResponse,
                401: genericResponse,
                403: genericResponse,
                500: genericResponse
            }
        }
    }, createMapel);

    fastify.delete('/api/mapel/:id', {
        onRequest: [verifyToken, verifyAdmin],
        schema: {
            description: 'Menghapus mapel (admin)',
            security: [{ bearerAuth: [] }],
            tags: ['Referensi'],
            params: {
                type: 'object',
                required: ['id'],
                properties: { id: { type: 'string' } }
            },
            response: {
                200: genericResponse,
                401: genericResponse,
                403: genericResponse,
                404: genericResponse,
                500: genericResponse
            }
        }
    }, deleteMapel);

    fastify.post('/api/kelas', {
        onRequest: [verifyToken, verifyAdmin],
        schema: {
            description: 'Menambah kelas-jurusan baru (admin)',
            security: [{ bearerAuth: [] }],
            tags: ['Referensi'],
            body: refBody,
            response: {
                200: refCreateSuccessResponse,
                400: genericResponse,
                401: genericResponse,
                403: genericResponse,
                500: genericResponse
            }
        }
    }, createKelas);

    fastify.delete('/api/kelas/:id', {
        onRequest: [verifyToken, verifyAdmin],
        schema: {
            description: 'Menghapus kelas-jurusan (admin)',
            security: [{ bearerAuth: [] }],
            tags: ['Referensi'],
            params: {
                type: 'object',
                required: ['id'],
                properties: { id: { type: 'string' } }
            },
            response: {
                200: genericResponse,
                401: genericResponse,
                403: genericResponse,
                404: genericResponse,
                500: genericResponse
            }
        }
    }, deleteKelas);

    fastify.post('/api/exam', {
        onRequest: [verifyToken],
        schema: {
            description: 'Membuat ruang ujian: satu mapel, satu link per kelas-jurusan, N token per link',
            tags: ['Exam'],
            security: [{ bearerAuth: [] }],
            body: createExamBody,
            response: {
                200: createExamSuccessResponse,
                400: genericResponse,
                401: genericResponse,
                500: genericResponse
            }
        }
    }, createExam);

    fastify.get('/api/exam', {
        onRequest: [verifyToken],
        schema: {
            description: 'Mendapat daftar semua ruang ujian milik user (admin: semua ruang ujian)',
            tags: ['Exam'],
            security: [{ bearerAuth: [] }],
            response: {
                200: getAllExamSuccessResponse,
                401: genericResponse,
                500: genericResponse
            }
        }
    }, getAllExam);

    fastify.get('/api/exam/export', {
        onRequest: [verifyToken],
        schema: {
            description: 'Mengekspor rekap sesi mapel + token sebagai file XLSX (admin: semua sesi, guru: miliknya)',
            tags: ['Exam'],
            security: [{ bearerAuth: [] }]
        }
    }, exportExam);

    fastify.get('/api/exam/export/:id_exam', {
        onRequest: [verifyToken],
        schema: {
            description: 'Mengekspor satu sesi mapel + token sebagai file XLSX',
            tags: ['Exam'],
            security: [{ bearerAuth: [] }],
            params: {
                type: 'object',
                required: ['id_exam'],
                properties: { id_exam: { type: 'string' } }
            }
        }
    }, exportExam);

    fastify.get('/api/exam/:token', {
        schema: {
            description: 'Mencari detil ujian berdasarkan token (token dicari di semua array tokens). Endpoint publik digunakan aplikasi Android setelah scan QR code.',
            tags: ['Exam (Publik)'],
            params: {
                type: 'object',
                properties: {
                    token: { type: 'string' }
                }
            },
            response: {
                200: examDetailSuccessResponse,
                401: genericResponse,
                404: genericResponse,
                500: genericResponse
            }
        }
    }, getExamByToken);

    fastify.put('/api/exam/:id_exam', {
        onRequest: [verifyToken],
        schema: {
            description: 'Mengubah ruang ujian: token existing dipertahankan selama baris kelas masih ada',
            tags: ['Exam'],
            security: [{ bearerAuth: [] }],
            params: {
                type: 'object',
                required: ['id_exam'],
                properties: {
                    id_exam: { type: 'string' }
                }
            },
            body: createExamBody,
            response: {
                200: createExamSuccessResponse,
                400: genericResponse,
                401: genericResponse,
                404: genericResponse,
                500: genericResponse
            }
        }
    }, updateExam);

    fastify.delete('/api/exam/:id_exam', {
        onRequest: [verifyToken],
        schema: {
            description: 'Menghapus ruang ujian beserta seluruh link dan token',
            tags: ['Exam'],
            security: [{ bearerAuth: [] }],
            params: {
                type: 'object',
                required: ['id_exam'],
                properties: {
                    id_exam: { type: 'string' }
                }
            },
            response: {
                200: genericResponse,
                400: genericResponse,
                401: genericResponse,
                404: genericResponse,
                500: genericResponse
            }
        }
    }, deleteExam);

    done();
}
