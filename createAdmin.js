
require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const Admin = require("./models/admin");

async function createAdmin() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);

        console.log("MongoDB connected!");

        const username = process.env.ADMIN_USERNAME;
        const password = process.env.ADMIN_PASSWORD;

        if (!username || !password) {
            throw new Error("Admin credentials are missing from .env");
        }

        if (password.length < 12) {
            throw new Error("Admin password must be at least 12 characters.");
        }

        const existingAdmin = await Admin.findOne({
            username: username.trim().toLowerCase()
        });

        if (existingAdmin) {
            console.log("This admin account already exists.");
            return;
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        await Admin.create({
            username: username.trim().toLowerCase(),
            password: hashedPassword
        });

        console.log("Admin account created successfully!");

    } catch (error) {
        console.error("Admin creation failed:", error.message);
    } finally {
        await mongoose.disconnect();
    }
}

createAdmin();
