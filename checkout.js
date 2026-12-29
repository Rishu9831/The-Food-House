
// =====================================
// 1. GET TABLE AND EXISTING ORDER ID
// =====================================

const checkoutParams = new URLSearchParams(window.location.search);

const checkoutTable = checkoutParams.get("table");
const existingOrderId = checkoutParams.get("order");

const tableElement = document.getElementById("tableNumber");
const dineTable = document.getElementById("dineTable");
const placeOrderBtn = document.getElementById("placeOrderBtn");

let validTable = false;
let existingOrder = null;
let checkoutCart = [];
let verifiedCustomerPhone = "";

if (checkoutTable && /^[1-9]\d*$/.test(checkoutTable)) {
    const formattedTable = `Table ${checkoutTable.padStart(2, "0")}`;

    tableElement.textContent = formattedTable;
    dineTable.textContent = formattedTable;

} else if (!checkoutTable) {
    tableElement.textContent = "Table 05 (Demo)";
    dineTable.textContent = "Table 05 (Demo)";

} else {
    tableElement.textContent = "Invalid Table";
    dineTable.textContent = "Invalid Table";
}


// =====================================
// 2. VERIFY TABLE USING MONGODB
// =====================================

async function verifyCheckoutTable() {

    if (!checkoutTable) {
        return true;
    }

    if (!/^[1-9]\d*$/.test(checkoutTable)) {
        alert("Invalid table number.");
        return false;
    }

    try {
        const response = await fetch("/api/tables");

        if (!response.ok) {
            throw new Error("Unable to verify table.");
        }

        const tables = await response.json();

        const selectedTable = tables.find(
            table => Number(table.number) === Number(checkoutTable)
        );

        if (!selectedTable || selectedTable.active === false) {
            alert("This table is inactive or does not exist.");
            return false;
        }

        validTable = true;

        return true;

    } catch (error) {
        console.error("Table verification error:", error);

        alert("Unable to verify your table. Please try again.");

        return false;
    }
}


// =====================================
// 3. GET CART FROM LOCAL STORAGE
// =====================================

try {
    checkoutCart = JSON.parse(
        localStorage.getItem("foodHouseCart")
    ) || [];

    if (!Array.isArray(checkoutCart)) {
        checkoutCart = [];
    }

} catch (error) {
    checkoutCart = [];
}


// =====================================
// 4. GET FOOD DETAILS
// =====================================

const checkoutItems = document.getElementById("checkoutItems");

function getFoodDetails(foodId) {
    return foodItems.find(
        food => String(food.id) === String(foodId)
    );
}


// =====================================
// 5. LOAD EXISTING ORDER SECURELY
// =====================================


async function loadExistingOrder() {

    if (!existingOrderId) {
        return true;
    }

    const phoneInput = document.getElementById("customerPhone");

    // Ask for the phone number before loading the existing order
    let customerPhone = phoneInput.value.trim();

    if (!customerPhone) {
        customerPhone = prompt(
            "Enter the same mobile number used when placing your original order:"
        );

        if (customerPhone === null) {
            alert("Mobile number verification is required.");
            placeOrderBtn.disabled = true;
            return false;
        }

        customerPhone = customerPhone.trim();
    }

    if (!/^[6-9]\d{9}$/.test(customerPhone)) {
        alert("Please enter a valid 10-digit mobile number.");
        placeOrderBtn.disabled = true;
        return false;
    }

    try {
        const response = await fetch(
            `/api/orders/customer/${encodeURIComponent(existingOrderId)}?phone=${encodeURIComponent(customerPhone)}`
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.message || "Unable to verify your existing order."
            );
        }

        existingOrder = data;
        verifiedCustomerPhone = customerPhone;

        if (
            existingOrder.orderStatus === "Served" ||
            existingOrder.orderStatus === "Cancelled" ||
            String(existingOrder.paymentStatus || "").toLowerCase() === "paid"
        ) {
            alert("This order is closed. You cannot add more items.");
            placeOrderBtn.disabled = true;
            return false;
        }

        if (
            String(existingOrder.tableNumber) !==
            String(checkoutTable || "5")
        ) {
            alert("Table number does not match the existing order.");
            placeOrderBtn.disabled = true;
            return false;
        }

        phoneInput.value = customerPhone;

        return true;

    } catch (error) {
        console.error("Existing order error:", error);

        alert(error.message || "Unable to load your existing order.");

        placeOrderBtn.disabled = true;
        return false;
    }
}



// =====================================
// 6. CALCULATE BILL
// =====================================

let subtotal = 0;
let totalItems = 0;

const TAX_RATE = 0.05;

function calculateBill() {

    subtotal = 0;
    totalItems = 0;

    // Include existing order items
    if (existingOrder) {
        existingOrder.items.forEach(item => {
            subtotal += Number(item.price) * Number(item.quantity);
            totalItems += Number(item.quantity);
        });
    }

    // Include newly selected cart items
    checkoutCart.forEach(item => {
        const food = getFoodDetails(item.id);

        if (!food) return;

        subtotal += Number(food.price) * Number(item.quantity);
        totalItems += Number(item.quantity);
    });
}


function displayBill() {

    calculateBill();

    const tax = subtotal * TAX_RATE;
    const grandTotal = subtotal + tax;

    document.getElementById("checkoutSubtotal").textContent =
        `₹${subtotal.toFixed(2)}`;

    document.getElementById("checkoutTax").textContent =
        `₹${tax.toFixed(2)}`;

    document.getElementById("checkoutTotal").textContent =
        `₹${grandTotal.toFixed(2)}`;
}


// =====================================
// 7. DISPLAY NEW CART ITEMS
// =====================================

function displayCheckoutItems() {

    checkoutItems.innerHTML = "";

    if (checkoutCart.length === 0) {
        checkoutItems.textContent = "Your cart is empty.";
        placeOrderBtn.disabled = true;
        return;
    }

    placeOrderBtn.disabled = false;

    checkoutCart.forEach(item => {

        const food = getFoodDetails(item.id);

        if (!food) return;

        const itemElement = document.createElement("div");
        itemElement.className = "checkout-food-item";

        const nameElement = document.createElement("div");
        nameElement.className = "checkout-food-name";

        const name = document.createElement("strong");
        name.textContent = food.name;

        const quantity = document.createElement("small");
        quantity.textContent = `Quantity: ${item.quantity}`;

        nameElement.append(name, quantity);

        const priceElement = document.createElement("span");
        priceElement.className = "checkout-food-price";

        priceElement.textContent =
            `₹${food.price * item.quantity}`;

        itemElement.append(nameElement, priceElement);

        checkoutItems.appendChild(itemElement);
    });

    displayBill();
}


// =====================================
// 8. PREFILL EXISTING CUSTOMER DETAILS
// =====================================

function prefillCustomerDetails() {

    if (!existingOrder) return;

    document.getElementById("customerName").value =
        existingOrder.customerName || "";

    // Keep the phone number entered by the customer.
    // It has already been verified against the existing order.

    document.getElementById("instructions").value = "";

    const paymentRadio = document.querySelector(
        `input[name="payment"][value="${existingOrder.paymentMethod}"]`
    );

    if (paymentRadio) {
        paymentRadio.checked = true;
    }

    placeOrderBtn.textContent = "Add to Existing Bill";
}


// =====================================
// 9. CONVERT CART ITEMS
// =====================================

function getNewItems() {

    return checkoutCart.map(item => {

        const food = getFoodDetails(item.id);

        if (!food) return null;

        return {
            foodId: String(item.id),
            name: food.name,
            price: Number(food.price),
            quantity: Number(item.quantity)
        };

    }).filter(Boolean);
}


// =====================================
// 10. ADD ITEMS TO EXISTING ORDER
// =====================================

async function addToExistingOrder(newItems, instructions) {

    if (
        existingOrder.orderStatus === "Served" ||
        existingOrder.orderStatus === "Cancelled" ||
        String(existingOrder.paymentStatus || "").toLowerCase() === "paid"
    ) {
        alert("This order is closed. You cannot add more items.");
        return;
    }

    const updatedItems = existingOrder.items.map(item => ({
        foodId: String(item.foodId || item.id),
        name: item.name,
        price: Number(item.price),
        quantity: Number(item.quantity)
    }));

    // Merge matching items
    newItems.forEach(newItem => {

        const matchingItem = updatedItems.find(
            item => item.foodId === newItem.foodId
        );

        if (matchingItem) {
            matchingItem.quantity += newItem.quantity;
        } else {
            updatedItems.push({ ...newItem });
        }
    });

    // Recalculate bill
    const newSubtotal = updatedItems.reduce(
        (total, item) =>
            total + item.price * item.quantity,
        0
    );

    const newTax = newSubtotal * TAX_RATE;
    const newGrandTotal = newSubtotal + newTax;

    // Preserve additional items history
    const additionalItems = [
        ...(existingOrder.additionalItems || []),
        {
            items: newItems,
            addedAt: new Date().toISOString()
        }
    ];

    let updatedInstructions = existingOrder.instructions || "";

    if (instructions) {
        updatedInstructions = updatedInstructions
            ? `${updatedInstructions}\nAdditional request: ${instructions}`
            : instructions;
    }

    const response = await fetch(
        `/api/orders/${existingOrder._id}/items`,
        {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                phone: verifiedCustomerPhone,
                items: updatedItems,
                subtotal: newSubtotal,
                tax: newTax,
                totalAmount: newGrandTotal,
                instructions: updatedInstructions,
                additionalItems: additionalItems
            })
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.message || "Unable to update existing order."
        );
    }

    // Clear cart only after successful database update
    localStorage.removeItem("foodHouseCart");

    // Keep phone available for the customer order-status page
    sessionStorage.setItem(
        "foodHouseCustomerPhone",
        verifiedCustomerPhone
    );

    alert(
        "Items added to your existing order!\n\n" +
        "Order ID: " + data.order.orderId + "\n" +
        "Updated Total: ₹" + Number(data.order.totalAmount).toFixed(2)
    );

    window.location.href =
        `order-status.html?order=${encodeURIComponent(data.order.orderId)}`;
}


// =====================================
// 11. CREATE A NEW ORDER IN MONGODB
// =====================================

async function createNewOrder(
    customerName,
    customerPhone,
    instructions,
    paymentMethod,
    newItems
) {

    calculateBill();

    const tax = subtotal * TAX_RATE;
    const grandTotal = subtotal + tax;

    const order = {

        orderId: "FH" + Date.now(),

        tableNumber: Number(checkoutTable || 5),

        customerName: customerName,

        phone: customerPhone,

        instructions: instructions,

        paymentMethod: paymentMethod,

        paymentStatus:
            paymentMethod === "Cash"
                ? "Pay at Counter"
                : "Payment Pending",

        items: newItems,

        subtotal: subtotal,

        tax: tax,

        totalAmount: grandTotal,

        orderStatus: "Received"
    };

    const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(order)
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Unable to place order.");
    }

    // Clear cart only after successful database save
    localStorage.removeItem("foodHouseCart");

    // Keep phone available for the customer order-status page
    sessionStorage.setItem(
        "foodHouseCustomerPhone",
        customerPhone
    );

    alert(
        "Order placed successfully!\n\n" +
        "Order ID: " + data.order.orderId + "\n" +
        "Table: " + data.order.tableNumber + "\n" +
        "Total: ₹" + Number(data.order.totalAmount).toFixed(2) + "\n" +
        "Payment: " + data.order.paymentStatus
    );

    window.location.href =
        `order-status.html?order=${encodeURIComponent(data.order.orderId)}`;
}


// =====================================
// 12. PLACE ORDER BUTTON
// =====================================

placeOrderBtn.addEventListener("click", async function () {

    if (checkoutCart.length === 0) {
        alert("Your cart is empty!");
        return;
    }

    if (checkoutTable && !validTable) {
        alert("Invalid or unavailable table!");
        return;
    }

    const customerName =
        document.getElementById("customerName").value.trim();

    const customerPhone =
        document.getElementById("customerPhone").value.trim();

    const instructions =
        document.getElementById("instructions").value.trim();

    if (!customerName) {
        alert("Please enter your name.");
        return;
    }

    if (!customerPhone) {
        alert("Please enter your mobile number.");
        return;
    }

    if (!/^[6-9]\d{9}$/.test(customerPhone)) {
        alert("Please enter a valid 10-digit mobile number.");
        return;
    }

    // Make sure the verified number has not been changed
    if (
        existingOrder &&
        customerPhone !== verifiedCustomerPhone
    ) {
        alert("Please use the same mobile number verified for this order.");
        return;
    }

    let paymentMethod;

    if (existingOrder) {
        paymentMethod = existingOrder.paymentMethod;

    } else {
        const selectedPayment = document.querySelector(
            'input[name="payment"]:checked'
        );

        if (!selectedPayment) {
            alert("Please select a payment method.");
            return;
        }

        paymentMethod = selectedPayment.value;
    }

    const newItems = getNewItems();

    if (newItems.length === 0) {
        alert("No valid food items found in your cart.");
        return;
    }

    try {
        placeOrderBtn.disabled = true;
        placeOrderBtn.textContent = "Processing...";

        if (existingOrder) {

            await addToExistingOrder(
                newItems,
                instructions
            );

        } else {

            await createNewOrder(
                customerName,
                customerPhone,
                instructions,
                paymentMethod,
                newItems
            );
        }

    } catch (error) {
        console.error("Checkout error:", error);

        alert(
            "Unable to process your order. Please try again.\n" +
            error.message
        );

        placeOrderBtn.disabled = false;

        placeOrderBtn.textContent =
            existingOrder ? "Add to Existing Bill" : "Place Order";
    }
});


// =====================================
// 13. INITIALIZE CHECKOUT
// =====================================

async function initializeCheckout() {

    placeOrderBtn.disabled = true;

    try {
        // Wait for menu data from MongoDB
        await menuDataReady;

        // Verify table using MongoDB
        const tableIsValid = await verifyCheckoutTable();

        if (!tableIsValid) return;

        // Load existing order if applicable
        const orderLoaded = await loadExistingOrder();

        if (!orderLoaded) return;

        prefillCustomerDetails();

        displayCheckoutItems();

    } catch (error) {
        console.error("Checkout initialization error:", error);

        alert("Unable to load checkout. Please refresh the page.");

        placeOrderBtn.disabled = true;
    }
}

initializeCheckout();
