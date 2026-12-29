
const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();

const Order = require("../models/order");
const Menu = require("../models/menu");
const Table = require("../models/table");
const requireAdmin = require("../middleware/adminAuth");

const TAX_RATE = 0.05;

const VALID_STATUSES = [
    "Received",
    "Preparing",
    "Ready to Serve",
    "Served",
    "Cancelled"
];

const VALID_PAYMENT_METHODS = ["UPI", "Card", "Cash"];

// =====================================
// HELPER FUNCTIONS
// =====================================

function roundMoney(amount) {
    return Math.round((amount + Number.EPSILON) * 100) / 100;
}

function isValidMongoId(id) {
    return mongoose.isValidObjectId(id);
}

function validateCustomer(name, phone) {
    return (
        typeof name === "string" &&
        name.trim().length > 0 &&
        /^[6-9]\d{9}$/.test(String(phone).trim())
    );
}

function validateItems(items) {
    return (
        Array.isArray(items) &&
        items.length > 0 &&
        items.every(item =>
            item.foodId !== undefined &&
            String(item.foodId).trim() !== "" &&
            Number.isInteger(Number(item.quantity)) &&
            Number(item.quantity) > 0 &&
            Number(item.quantity) <= 100
        )
    );
}

async function getVerifiedMenuItems(items) {
    if (!validateItems(items)) {
        throw new Error("Invalid food items or quantities.");
    }

    const foodIds = [
        ...new Set(items.map(item => Number(item.foodId)))
    ];

    if (foodIds.some(id => !Number.isSafeInteger(id) || id < 1)) {
        throw new Error("Invalid food item ID.");
    }

    const menuItems = await Menu.find({
        id: { $in: foodIds }
    });

    const menuMap = new Map(
        menuItems.map(food => [Number(food.id), food])
    );

    const verifiedItems = [];

    for (const item of items) {
        const food = menuMap.get(Number(item.foodId));

        if (!food) {
            throw new Error(`Food item ${item.foodId} does not exist.`);
        }

        if (!food.available) {
            throw new Error(`${food.name} is currently unavailable.`);
        }

        verifiedItems.push({
            foodId: String(food.id),
            name: food.name,
            price: Number(food.price),
            quantity: Number(item.quantity)
        });
    }

    return verifiedItems;
}

function calculateTotals(items) {
    const subtotal = roundMoney(
        items.reduce(
            (total, item) => total + item.price * item.quantity,
            0
        )
    );

    const tax = roundMoney(subtotal * TAX_RATE);

    const totalAmount = roundMoney(subtotal + tax);

    return { subtotal, tax, totalAmount };
}


// =====================================
// 1. PLACE A NEW ORDER (PUBLIC)
// =====================================

router.post("/", async (req, res) => {
    try {
        const {
            orderId,
            customerName,
            phone,
            tableNumber,
            items,
            instructions,
            paymentMethod
        } = req.body;

        if (!validateCustomer(customerName, phone)) {
            return res.status(400).json({
                message: "Please enter a valid name and 10-digit mobile number."
            });
        }

        if (typeof orderId !== "string" || !orderId.trim()) {
            return res.status(400).json({
                message: "Invalid order ID."
            });
        }

        if (!VALID_PAYMENT_METHODS.includes(paymentMethod)) {
            return res.status(400).json({
                message: "Invalid payment method."
            });
        }

        const number = Number(tableNumber);

        if (!Number.isSafeInteger(number) || number < 1) {
            return res.status(400).json({
                message: "Invalid table number."
            });
        }

        const table = await Table.findOne({
            number,
            active: true
        });

        if (!table) {
            return res.status(400).json({
                message: "This table does not exist or is inactive."
            });
        }

        const verifiedItems = await getVerifiedMenuItems(items);
        const totals = calculateTotals(verifiedItems);

        const existingOrder = await Order.findOne({ orderId });

        if (existingOrder) {
            return res.status(409).json({
                message: "This order ID already exists."
            });
        }

        const newOrder = new Order({
            orderId: orderId.trim(),
            customerName: customerName.trim(),
            phone: String(phone).trim(),
            tableNumber: number,
            items: verifiedItems,
            subtotal: totals.subtotal,
            tax: totals.tax,
            totalAmount: totals.totalAmount,
            instructions: String(instructions || "").trim(),
            paymentMethod,
            paymentStatus: paymentMethod === "Cash"
                ? "Pay at Counter"
                : "Payment Pending",
            orderStatus: "Received"
        });

        const savedOrder = await newOrder.save();

        res.status(201).json({
            message: "Order placed successfully!",
            order: savedOrder
        });

    } catch (error) {
        console.error("Place order error:", error);

        res.status(400).json({
            message: "Failed to place order",
            error: error.message
        });
    }
});


// =====================================
// 2. CUSTOMER ORDER TRACKING (PUBLIC)
// =====================================

router.get("/track", async (req, res) => {
    try {
        const phone = String(req.query.phone || "").trim();

        if (!/^[6-9]\d{9}$/.test(phone)) {
            return res.status(400).json({
                message: "Please enter a valid mobile number."
            });
        }

        const orders = await Order.find({ phone })
            .select("orderId tableNumber orderStatus createdAt totalAmount")
            .sort({ createdAt: -1 })
            .limit(20)
            .lean();

        res.status(200).json(orders);

    } catch (error) {
        console.error("Customer tracking error:", error);

        res.status(500).json({
            message: "Unable to retrieve orders."
        });
    }
});


// =====================================
// 3. GET ONE CUSTOMER ORDER (PUBLIC)
// Requires order ID AND matching phone
// =====================================

router.get("/customer/:orderId", async (req, res) => {
    try {
        const orderId = String(req.params.orderId || "").trim();
        const phone = String(req.query.phone || "").trim();

        if (!orderId || !/^[6-9]\d{9}$/.test(phone)) {
            return res.status(400).json({
                message: "Valid order ID and mobile number are required."
            });
        }

        const order = await Order.findOne({
            orderId,
            phone
        });

        if (!order) {
            return res.status(404).json({
                message: "Order not found. Please check your details."
            });
        }

        res.status(200).json(order);

    } catch (error) {
        console.error("Customer order lookup error:", error);

        res.status(500).json({
            message: "Unable to retrieve order."
        });
    }
});


// =====================================
// 4. GET ALL ORDERS (ADMIN ONLY)
// =====================================

router.get("/", requireAdmin, async (req, res) => {
    try {
        const orders = await Order.find()
            .sort({ createdAt: -1 });

        res.status(200).json(orders);

    } catch (error) {
        console.error("Fetch orders error:", error);

        res.status(500).json({
            message: "Failed to fetch orders."
        });
    }
});


// =====================================
// 5. UPDATE ORDER STATUS (ADMIN ONLY)
// =====================================

router.patch("/:id/status", requireAdmin, async (req, res) => {
    try {
        const { orderStatus } = req.body;

        if (!VALID_STATUSES.includes(orderStatus)) {
            return res.status(400).json({
                message: "Invalid order status."
            });
        }

        if (!isValidMongoId(req.params.id)) {
            return res.status(400).json({
                message: "Invalid order ID."
            });
        }

        const order = await Order.findById(req.params.id);

        if (!order) {
            return res.status(404).json({
                message: "Order not found."
            });
        }

        if (
            order.orderStatus === "Served" ||
            order.orderStatus === "Cancelled"
        ) {
            return res.status(400).json({
                message: "Completed or cancelled orders cannot be changed."
            });
        }

        const allowedTransitions = {
            "Received": ["Preparing", "Cancelled"],
            "Preparing": ["Ready to Serve", "Cancelled"],
            "Ready to Serve": ["Served", "Cancelled"]
        };

        if (
            orderStatus !== order.orderStatus &&
            !allowedTransitions[order.orderStatus]?.includes(orderStatus)
        ) {
            return res.status(400).json({
                message: "Invalid order status transition."
            });
        }

        order.orderStatus = orderStatus;

        await order.save();

        res.status(200).json({
            message: "Order status updated successfully!",
            order
        });

    } catch (error) {
        console.error("Update status error:", error);

        res.status(500).json({
            message: "Failed to update order status."
        });
    }
});


// =====================================
// 6. UPDATE PAYMENT STATUS (ADMIN ONLY)
// =====================================

router.patch("/:id/payment", requireAdmin, async (req, res) => {
    try {
        if (!isValidMongoId(req.params.id)) {
            return res.status(400).json({
                message: "Invalid order ID."
            });
        }

        const order = await Order.findById(req.params.id);

        if (!order) {
            return res.status(404).json({
                message: "Order not found."
            });
        }

        if (order.orderStatus === "Cancelled") {
            return res.status(400).json({
                message: "Cancelled orders cannot be marked as paid."
            });
        }

        if (order.orderStatus !== "Served") {
            return res.status(400).json({
                message: "Payment can only be marked as paid after serving."
            });
        }

        if (order.paymentStatus === "Paid") {
            return res.status(400).json({
                message: "This order is already paid."
            });
        }

        order.paymentStatus = "Paid";

        await order.save();

        res.status(200).json({
            message: "Payment marked as paid successfully!",
            order
        });

    } catch (error) {
        console.error("Payment update error:", error);

        res.status(500).json({
            message: "Failed to update payment status."
        });
    }
});


// =====================================
// 7. ADD ITEMS TO EXISTING ORDER
// Requires matching customer phone
// =====================================

router.patch("/:id/items", async (req, res) => {
    try {
        if (!isValidMongoId(req.params.id)) {
            return res.status(400).json({
                message: "Invalid order ID."
            });
        }

        const phone = String(req.body.phone || "").trim();

        if (!/^[6-9]\d{9}$/.test(phone)) {
            return res.status(400).json({
                message: "Please provide a valid mobile number."
            });
        }

        const order = await Order.findOne({
            _id: req.params.id,
            phone
        });

        if (!order) {
            return res.status(404).json({
                message: "Order not found or mobile number does not match."
            });
        }

        if (
            order.orderStatus === "Served" ||
            order.orderStatus === "Cancelled" ||
            order.paymentStatus === "Paid"
        ) {
            return res.status(400).json({
                message: "Items cannot be added to a served, cancelled, or paid order."
            });
        }

        const { items, instructions } = req.body;

        if (!validateItems(items)) {
            return res.status(400).json({
                message: "Invalid order items or quantities."
            });
        }

        const existingItems = order.items.map(item => ({
            foodId: String(item.foodId),
            name: item.name,
            price: Number(item.price),
            quantity: Number(item.quantity)
        }));

        const existingMap = new Map(
            existingItems.map(item => [item.foodId, item])
        );

        const incomingIds = items.map(item => String(item.foodId));

        if (new Set(incomingIds).size !== incomingIds.length) {
            return res.status(400).json({
                message: "Duplicate food entries are not allowed."
            });
        }

        const incomingMap = new Map(
            items.map(item => [String(item.foodId), item])
        );

        for (const oldItem of existingItems) {
            const incoming = incomingMap.get(oldItem.foodId);

            if (
                !incoming ||
                Number(incoming.quantity) < oldItem.quantity
            ) {
                return res.status(400).json({
                    message: "Existing order quantities cannot be reduced."
                });
            }

            if (
                incoming.name !== oldItem.name ||
                Number(incoming.price) !== oldItem.price
            ) {
                return res.status(400).json({
                    message: "Existing food item details cannot be modified."
                });
            }
        }

        const additions = [];

        for (const item of items) {
            const foodId = String(item.foodId);
            const oldItem = existingMap.get(foodId);

            const oldQuantity = oldItem ? oldItem.quantity : 0;
            const newQuantity = Number(item.quantity);

            const addedQuantity = newQuantity - oldQuantity;

            if (addedQuantity > 0) {
                additions.push({
                    foodId,
                    quantity: addedQuantity
                });
            }
        }

        if (additions.length === 0) {
            return res.status(400).json({
                message: "No new food items were added."
            });
        }

        const verifiedAdditions = await getVerifiedMenuItems(additions);

        const updatedItems = existingItems.map(oldItem => {
            const incoming = incomingMap.get(oldItem.foodId);

            return {
                foodId: oldItem.foodId,
                name: oldItem.name,
                price: oldItem.price,
                quantity: Number(incoming.quantity)
            };
        });

        for (const newItem of verifiedAdditions) {
            const existing = updatedItems.find(
                item => item.foodId === newItem.foodId
            );

            if (!existing) {
                updatedItems.push(newItem);
            }
        }

        const additionalSubtotal = roundMoney(
            verifiedAdditions.reduce(
                (total, item) => total + item.price * item.quantity,
                0
            )
        );

        order.additionalItems.push({
            items: verifiedAdditions,
            addedAt: new Date()
        });

        order.items = updatedItems;

        order.subtotal = roundMoney(
            Number(order.subtotal) + additionalSubtotal
        );

        order.tax = roundMoney(order.subtotal * TAX_RATE);

        order.totalAmount = roundMoney(
            order.subtotal + order.tax
        );

        if (instructions !== undefined) {
            order.instructions = String(instructions).trim();
        }

        await order.save();

        res.status(200).json({
            message: "Additional items added successfully!",
            order
        });

    } catch (error) {
        console.error("Add items error:", error);

        res.status(400).json({
            message: "Failed to update order",
            error: error.message
        });
    }
});

module.exports = router;
