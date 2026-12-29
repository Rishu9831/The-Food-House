
const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema({

    orderId: {
        type: String,
        required: true,
        unique: true
    },

    customerName: {
        type: String,
        required: true
    },

    phone: {
        type: String,
        required: true
    },

    tableNumber: {
        type: Number,
        required: true
    },

    items: [
        {
            foodId: {
                type: String,
                required: true
            },
            name: {
                type: String,
                required: true
            },
            price: {
                type: Number,
                required: true
            },
            quantity: {
                type: Number,
                required: true
            }
        }
    ],

    totalAmount: {
        type: Number,
        required: true
    },

    instructions: {
        type: String,
        default: ""
    },

    paymentMethod: {
        type: String,
        required: true
    },

    paymentStatus: {
        type: String,
        default: "Not Paid"
    },

    orderStatus: {
        type: String,
        default: "Received"
    },

    subtotal: {
        type: Number,
        default: 0
    },

    tax: {
        type: Number,
        default: 0
    },

    additionalItems: [
        {
            items: [
                {
                    foodId: String,
                    name: String,
                    price: Number,
                    quantity: Number
                }
            ],
            addedAt: {
                type: Date,
                default: Date.now
            }
        }
    ]

}, { timestamps: true });

module.exports = mongoose.model("Order", orderSchema);
