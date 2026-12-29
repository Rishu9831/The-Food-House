
const phoneInput = document.getElementById("phoneNumber");
const findOrdersBtn = document.getElementById("findOrdersBtn");
const errorMessage = document.getElementById("errorMessage");
const ordersSection = document.getElementById("ordersSection");
const ordersList = document.getElementById("ordersList");
const resultMessage = document.getElementById("resultMessage");


// =====================================
// 1. PRESERVE TABLE NUMBER
// =====================================

const trackParams = new URLSearchParams(window.location.search);

const tableNumber = trackParams.get("table");
const orderId = trackParams.get("order");

const backToMenu = document.getElementById("backToMenu");

const menuParams = new URLSearchParams();

if (tableNumber) {
    menuParams.set("table", tableNumber);
}

if (orderId) {
    menuParams.set("order", orderId);
}

if (menuParams.toString()) {
    backToMenu.href = `index.html?${menuParams.toString()}`;
}


// =====================================
// 2. FIND CUSTOMER ORDERS
// =====================================

async function findOrders() {

    const phoneNumber = phoneInput.value.trim();

    errorMessage.textContent = "";
    ordersList.innerHTML = "";
    ordersSection.hidden = true;

    if (!/^[6-9]\d{9}$/.test(phoneNumber)) {

        errorMessage.textContent =
            "Please enter a valid 10-digit mobile number.";

        return;
    }

    try {

        findOrdersBtn.disabled = true;
        findOrdersBtn.textContent = "Searching...";

        // Fetch only orders matching this phone number

        const response = await fetch(
            `/api/orders/track?phone=${encodeURIComponent(phoneNumber)}`
        );

        if (!response.ok) {
            throw new Error("Unable to fetch orders.");
        }

        const matchingOrders = await response.json();

        ordersSection.hidden = false;

        // No matching orders

        if (matchingOrders.length === 0) {

            resultMessage.textContent =
                "No orders were found for this mobile number.";

            return;
        }

        resultMessage.textContent =
            `We found ${matchingOrders.length} order(s) for your number.`;

        // Display matching orders

        matchingOrders.forEach(order => {

            const card = document.createElement("div");
            card.className = "order-result-card";

            const top = document.createElement("div");
            top.className = "order-result-top";

            const id = document.createElement("h3");
            id.textContent = order.orderId;

            const status = document.createElement("span");
            status.className = "order-status";
            status.textContent = order.orderStatus;

            top.append(id, status);

            const table = document.createElement("p");

            table.textContent =
                `Table: ${String(order.tableNumber).padStart(2, "0")}`;

            const date = document.createElement("p");

            const orderDate = new Date(order.createdAt);

            date.textContent = Number.isNaN(orderDate.getTime())
                ? "Date unavailable"
                : `Order Date: ${orderDate.toLocaleString()}`;

            const total = document.createElement("p");
            total.className = "order-total";

            total.textContent =
                `Total: ₹${Number(order.totalAmount).toFixed(2)}`;

            const trackLink = document.createElement("a");

            trackLink.href =
                `order-status.html?order=${encodeURIComponent(order.orderId)}`;

            trackLink.textContent = "Track This Order";

            card.append(top, table, date, total, trackLink);

            ordersList.appendChild(card);

        });

    } catch (error) {

        console.error("Find orders error:", error);

        errorMessage.textContent =
            "Unable to retrieve orders. Please try again.";

    } finally {

        findOrdersBtn.disabled = false;
        findOrdersBtn.textContent = "Find My Orders";

    }

}


// =====================================
// 3. BUTTON CLICK
// =====================================

findOrdersBtn.addEventListener("click", findOrders);


// =====================================
// 4. ENTER KEY SUPPORT
// =====================================

phoneInput.addEventListener("keydown", event => {

    if (event.key === "Enter") {
        findOrders();
    }

});
