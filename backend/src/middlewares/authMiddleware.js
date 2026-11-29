export const verifyToken = async (req, res) => {
    try {
        await req.jwtVerify();
    } catch {
        return res.status(401).send({
            status: 401,
            message: 'Unauthorized! Token tidak valid atau kadaluarsa.'
        });
    }
};

// Wajib dipasang setelah verifyToken di onRequest array
export const verifyAdmin = async (req, res) => {
    if (req.user?.role !== 'admin') {
        return res.status(403).send({
            status: 403,
            message: 'Akses ditolak! Hanya admin yang diizinkan.'
        });
    }
};
