
const express = require("express");
const router = express.Router();

const Menu = require("../models/menu");
const requireAdmin = require("../middleware/adminAuth");

// =====================================
// 1. GET ALL MENU ITEMS (PUBLIC)
// =====================================

router.get("/", async (req, res) => {
    try {
        const menuItems = await Menu.find().sort({ id: 1 });

        res.status(200).json(menuItems);

    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch menu items",
            error: error.message
        });
    }
});


// =====================================
// 2. ADD NEW FOOD ITEM (ADMIN ONLY)
// =====================================

router.post("/", requireAdmin, async (req, res) => {
    try {
        const {
            id,
            name,
            category,
            price,
            description,
            image,
            available
        } = req.body;

        if (
            !Number.isInteger(Number(id)) ||
            !name?.trim() ||
            !category?.trim() ||
            !Number.isFinite(Number(price)) ||
            Number(price) <= 0
        ) {
            return res.status(400).json({
                message: "Please provide valid food item details."
            });
        }

        const existingFood = await Menu.findOne({
            id: Number(id)
        });

        if (existingFood) {
            return res.status(409).json({
                message: "A food item with this ID already exists."
            });
        }

        const newFood = new Menu({
            id: Number(id),
            name: name.trim(),
            category: category.trim(),
            price: Number(price),
            description: description || "",
            image: image || "",
            available: available !== false
        });

        const savedFood = await newFood.save();

        res.status(201).json({
            message: "Food item added successfully!",
            food: savedFood
        });

    } catch (error) {
        res.status(400).json({
            message: "Failed to add food item",
            error: error.message
        });
    }
});


// =====================================
// 3. UPDATE FOOD ITEM (ADMIN ONLY)
// =====================================

router.put("/:id", requireAdmin, async (req, res) => {
    try {
        const {
            name,
            category,
            price,
            description,
            image
        } = req.body;

        if (
            !name?.trim() ||
            !category?.trim() ||
            !Number.isFinite(Number(price)) ||
            Number(price) <= 0
        ) {
            return res.status(400).json({
                message: "Please provide valid food item details."
            });
        }

        const updatedFood = await Menu.findOneAndUpdate(
            { id: Number(req.params.id) },
            {
                name: name.trim(),
                category: category.trim(),
                price: Number(price),
                description: description || "",
                image: image || ""
            },
            { new: true, runValidators: true }
        );

        if (!updatedFood) {
            return res.status(404).json({
                message: "Food item not found."
            });
        }

        res.status(200).json({
            message: "Food item updated successfully!",
            food: updatedFood
        });

    } catch (error) {
        res.status(400).json({
            message: "Failed to update food item",
            error: error.message
        });
    }
});


// =====================================
// 4. CHANGE FOOD AVAILABILITY (ADMIN ONLY)
// =====================================

router.patch("/:id/availability", requireAdmin, async (req, res) => {
    try {
        const { available } = req.body;

        if (typeof available !== "boolean") {
            return res.status(400).json({
                message: "Availability must be true or false."
            });
        }

        const updatedFood = await Menu.findOneAndUpdate(
            { id: Number(req.params.id) },
            { available },
            { new: true, runValidators: true }
        );

        if (!updatedFood) {
            return res.status(404).json({
                message: "Food item not found."
            });
        }

        res.status(200).json({
            message: "Food availability updated successfully!",
            food: updatedFood
        });

    } catch (error) {
        res.status(400).json({
            message: "Failed to update availability",
            error: error.message
        });
    }
});


// =====================================
// 5. DELETE FOOD ITEM (ADMIN ONLY)
// =====================================

router.delete("/:id", requireAdmin, async (req, res) => {
    try {
        const deletedFood = await Menu.findOneAndDelete({
            id: Number(req.params.id)
        });

        if (!deletedFood) {
            return res.status(404).json({
                message: "Food item not found."
            });
        }

        res.status(200).json({
            message: "Food item deleted successfully!"
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to delete food item",
            error: error.message
        });
    }
});

module.exports = router;
