
const express = require("express");
const bcrypt = require("bcrypt");
const Admin = require("../models/admin");

const router = express.Router();

// =====================================
// 1. ADMIN LOGIN
// =====================================

router.post("/login", async (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({
                success: false,
                message: "Username and password are required."
            });
        }

        const admin = await Admin.findOne({
            username: username.trim().toLowerCase()
        });

        if (!admin) {
            return res.status(401).json({
                success: false,
                message: "Invalid username or password."
            });
        }

        const passwordMatch = await bcrypt.compare(
            password,
            admin.password
        );

        if (!passwordMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid username or password."
            });
        }

        // Prevent session fixation
        req.session.regenerate((error) => {
            if (error) {
                return res.status(500).json({
                    success: false,
                    message: "Unable to create login session."
                });
            }

            req.session.adminId = admin._id.toString();

            req.session.save((error) => {
                if (error) {
                    return res.status(500).json({
                        success: false,
                        message: "Unable to save login session."
                    });
                }

                res.json({
                    success: true,
                    message: "Admin login successful."
                });
            });
        });

    } catch (error) {
        console.error("Admin login error:", error);

        res.status(500).json({
            success: false,
            message: "Something went wrong."
        });
    }
});


// =====================================
// 2. CHECK ADMIN LOGIN
// =====================================

router.get("/me", async (req, res) => {
    try {
        if (!req.session.adminId) {
            return res.status(401).json({
                success: false,
                message: "Admin not logged in."
            });
        }

        const admin = await Admin.findById(
            req.session.adminId
        ).select("_id username");

        if (!admin) {
            return res.status(401).json({
                success: false,
                message: "Admin account not found."
            });
        }

        res.json({
            success: true,
            admin: {
                id: admin._id,
                username: admin.username
            }
        });

    } catch (error) {
        console.error("Admin session error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to verify admin session."
        });
    }
});


// =====================================
// 3. ADMIN LOGOUT
// =====================================

router.post("/logout", (req, res) => {

    req.session.destroy((error) => {

        if (error) {
            return res.status(500).json({
                success: false,
                message: "Logout failed."
            });
        }

        res.clearCookie("foodhouse.admin.sid", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax"
        });

        res.json({
            success: true,
            message: "Logged out successfully."
        });
    });

});

module.exports = router;
