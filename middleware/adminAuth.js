
const Admin = require("../models/admin");

async function requireAdmin(req, res, next) {
    try {
        if (!req.session || !req.session.adminId) {
            return res.status(401).json({
                success: false,
                message: "Admin login required."
            });
        }

        const admin = await Admin.findById(
            req.session.adminId
        ).select("_id");

        if (!admin) {
            req.session.destroy(() => {});

            return res.status(401).json({
                success: false,
                message: "Admin session is invalid. Please log in again."
            });
        }

        next();

    } catch (error) {
        console.error("Admin authentication error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to verify admin access."
        });
    }
}

module.exports = requireAdmin;
