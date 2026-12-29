
const express = require("express");
const router = express.Router();

const Table = require("../models/table");
const requireAdmin = require("../middleware/adminAuth");

// =====================================
// 1. GET ALL TABLES (PUBLIC)
// =====================================

router.get("/", async (req, res) => {
    try {
        const tables = await Table.find().sort({ number: 1 });

        res.status(200).json(tables);

    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch tables",
            error: error.message
        });
    }
});


// =====================================
// 2. ADD NEW TABLE (ADMIN ONLY)
// =====================================

router.post("/", requireAdmin, async (req, res) => {
    try {
        const number = Number(req.body.number);

        if (!Number.isSafeInteger(number) || number < 1) {
            return res.status(400).json({
                message: "Please enter a valid table number."
            });
        }

        const existingTable = await Table.findOne({ number });

        if (existingTable) {
            return res.status(409).json({
                message: "This table number already exists."
            });
        }

        const newTable = new Table({ number });

        const savedTable = await newTable.save();

        res.status(201).json({
            message: "Table added successfully!",
            table: savedTable
        });

    } catch (error) {
        res.status(400).json({
            message: "Failed to add table",
            error: error.message
        });
    }
});


// =====================================
// 3. ACTIVATE / DEACTIVATE TABLE (ADMIN ONLY)
// =====================================

router.patch("/:number/availability", requireAdmin, async (req, res) => {
    try {
        const { active } = req.body;
        const number = Number(req.params.number);

        if (
            !Number.isSafeInteger(number) ||
            number < 1 ||
            typeof active !== "boolean"
        ) {
            return res.status(400).json({
                message: "Invalid table number or status."
            });
        }

        const updatedTable = await Table.findOneAndUpdate(
            { number },
            { active },
            { new: true, runValidators: true }
        );

        if (!updatedTable) {
            return res.status(404).json({
                message: "Table not found."
            });
        }

        res.status(200).json({
            message: "Table status updated successfully!",
            table: updatedTable
        });

    } catch (error) {
        res.status(400).json({
            message: "Failed to update table status",
            error: error.message
        });
    }
});


// =====================================
// 4. DELETE TABLE (ADMIN ONLY)
// =====================================

router.delete("/:number", requireAdmin, async (req, res) => {
    try {
        const number = Number(req.params.number);

        if (!Number.isSafeInteger(number) || number < 1) {
            return res.status(400).json({
                message: "Invalid table number."
            });
        }

        const deletedTable = await Table.findOneAndDelete({ number });

        if (!deletedTable) {
            return res.status(404).json({
                message: "Table not found."
            });
        }

        res.status(200).json({
            message: "Table deleted successfully!"
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to delete table",
            error: error.message
        });
    }
});

module.exports = router;
