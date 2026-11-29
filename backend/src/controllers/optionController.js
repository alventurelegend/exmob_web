import OptionModel from '../models/Option.js';

export const getOptions = async (req, res) => {
    const result = await OptionModel.getAll(req.server);
    return res.status(result.status).send(result);
};

export const createMapel = async (req, res) => {
    const result = await OptionModel.createMapel(req.server, req.body?.nama);
    return res.status(result.status).send(result);
};

export const deleteMapel = async (req, res) => {
    const result = await OptionModel.deleteMapel(req.server, req.params.id);
    return res.status(result.status).send(result);
};

export const createKelas = async (req, res) => {
    const result = await OptionModel.createKelas(req.server, req.body?.nama);
    return res.status(result.status).send(result);
};

export const deleteKelas = async (req, res) => {
    const result = await OptionModel.deleteKelas(req.server, req.params.id);
    return res.status(result.status).send(result);
};
