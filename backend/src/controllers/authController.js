import UserModel from '../models/User.js';

// Error dilempar ke setErrorHandler global di app.js
export const register = async (req, res) => {
    const result = await UserModel.register(req.server, req.body);
    return res.status(result.status).send(result);
};

export const login = async (req, res) => {
    const result = await UserModel.login(req.server, req.body);
    return res.status(result.status).send(result);
};
