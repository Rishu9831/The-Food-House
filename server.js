
require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const session = require("express-session");
const MongoStore = require("connect-mongo").default;

const orderRoutes = require("./routes/orderRoutes");
const menuRoutes = require("./routes/menuRoutes");
const tableRoutes = require("./routes/tableRoutes");
const adminAuthRoutes = require("./routes/adminAuthRoutes");

const app = express();
app.set("trust proxy", 1);

// =====================================
// 1. BASIC MIDDLEWARE
// =====================================

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// =====================================
// 2. ADMIN SESSION CONFIGURATION
// =====================================

app.use(
    session({
        name: "foodhouse.admin.sid",

        secret: process.env.SESSION_SECRET,

        resave: false,

        saveUninitialized: false,

        store: MongoStore.create({
            mongoUrl: process.env.MONGODB_URI,
            collectionName: "admin_sessions",
            ttl: 14 * 24 * 60 * 60
        }),

        cookie: {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 14 * 24 * 60 * 60 * 1000
        }
    })
);

// =====================================
// 3. PROTECT ADMIN PAGES
// =====================================

const protectedAdminPages = [
    "/admin.html",
    "/menu-admin.html",
    "/table-admin.html"
];

app.use((req, res, next) => {

    if (protectedAdminPages.includes(req.path)) {

        if (!req.session || !req.session.adminId) {
            return res.redirect("/admin-login.html");
        }

    }

    next();

});

// =====================================
// 4. SERVE FRONTEND FILES
// =====================================

app.use(express.static(__dirname));

// =====================================
// 4. API ROUTES
// =====================================

app.use("/api/orders", orderRoutes);
app.use("/api/menu", menuRoutes);
app.use("/api/tables", tableRoutes);
app.use("/api/admin", adminAuthRoutes);

// =====================================
// 5. HEALTH CHECK
// =====================================

app.get("/api/health", (req, res) => {
    res.json({
        message: "The Food House backend is running!",
        status: "Success"
    });
});

// =====================================
// 6. CONNECT DATABASE AND START SERVER
// =====================================

const startServer = async () => {
    try {

        await mongoose.connect(process.env.MONGODB_URI);

        console.log("MongoDB connected successfully!");

        const PORT = process.env.PORT || 3000;

        app.listen(PORT, () => {
            console.log(
                `Server running at http://localhost:${PORT}`
            );
        });

    } catch (error) {

        console.error(
            "Server startup failed:",
            error.message
        );

    }
};

startServer();
