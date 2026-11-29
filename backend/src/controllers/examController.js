import ExamModel from '../models/Exam.js';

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
