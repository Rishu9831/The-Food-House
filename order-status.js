
// =====================================
// 1. GET ORDER ID AND CUSTOMER PHONE
// =====================================

const params = new URLSearchParams(window.location.search);
const orderId = params.get("order");

let currentOrder = null;
let refreshInterval = null;

let customerPhone = sessionStorage.getItem(
    "foodHouseCustomerPhone"
);

// =====================================
// 2. GET ORDER FROM MONGODB SECURELY
// =====================================

async function getOrder() {

    try {

        // Ask for phone number if it is not saved
        if (!customerPhone) {

            const enteredPhone = prompt(
                "Enter the mobile number used when placing this order:"
            );

            if (enteredPhone === null) {
                return null;
            }

            customerPhone = enteredPhone.trim();

            if (!/^[6-9]\d{9}$/.test(customerPhone)) {
                alert("Please enter a valid 10-digit mobile number.");
                customerPhone = "";
                return null;
            }

            sessionStorage.setItem(
                "foodHouseCustomerPhone",
                customerPhone
            );
        }

        const response = await fetch(
            `/api/orders/customer/${encodeURIComponent(orderId)}?phone=${encodeURIComponent(customerPhone)}`
        );

        const data = await response.json();

        if (!response.ok) {

            // If phone is incorrect, allow another attempt
            if (response.status === 404) {

                sessionStorage.removeItem("foodHouseCustomerPhone");
                customerPhone = "";

                alert(
                    "Order not found. Please check your order ID and mobile number."
                );
            }

            throw new Error(
                data.message || "Unable to fetch your order."
            );
        }

        return data;

    } catch (error) {

        console.error("Error fetching order:", error);
        return null;

    }
}


// =====================================
// 3. DISPLAY ORDER ITEMS
// =====================================

function displayOrderedItems(order) {

    const orderedItems = document.getElementById("orderedItems");

    orderedItems.innerHTML = "";

    order.items.forEach(item => {

        const row = document.createElement("div");
        row.className = "ordered-item";

        const name = document.createElement("span");
        name.textContent = `${item.name} × ${item.quantity}`;

        const price = document.createElement("strong");
        price.textContent =
            `₹${item.price * item.quantity}`;

        row.append(name, price);
        orderedItems.appendChild(row);

    });

}


// =====================================
// 4. DISPLAY ADDITIONAL ITEM HISTORY
// =====================================

function displayAdditionalHistory(order) {

    const oldSection = document.getElementById("additionalHistory");

    if (oldSection) {
        oldSection.remove();
    }

    const history = Array.isArray(order.additionalItems)
        ? order.additionalItems
        : [];

    const historySection = document.createElement("section");

    historySection.id = "additionalHistory";
    historySection.className = "tracking-card";

    const heading = document.createElement("h2");
    heading.textContent = "Additional Items History";

    historySection.appendChild(heading);

    if (history.length === 0) {

        const message = document.createElement("p");

        message.textContent =
            "No additional items have been added to this order yet.";

        historySection.appendChild(message);

    } else {

        history.forEach((addition, index) => {

            const batch = document.createElement("div");
            batch.className = "additional-order-batch";

            const batchHeading = document.createElement("h3");
            batchHeading.textContent =
                `Additional Order ${index + 1}`;

            const date = document.createElement("small");

            const addedDate = new Date(addition.addedAt);

            date.textContent = Number.isNaN(addedDate.getTime())
                ? "Date unavailable"
                : `Added on: ${addedDate.toLocaleString()}`;

            batch.append(batchHeading, date);

            let batchTotal = 0;

            addition.items.forEach(item => {

                const row = document.createElement("div");
                row.className = "ordered-item";

                const name = document.createElement("span");

                name.textContent =
                    `${item.name} × ${item.quantity}`;

                const price = document.createElement("strong");

                price.textContent =
                    `₹${item.price * item.quantity}`;

                batchTotal += item.price * item.quantity;

                row.append(name, price);
                batch.appendChild(row);

            });

            const total = document.createElement("p");

            total.className = "additional-batch-total";

            total.textContent =
                `Additional items subtotal: ₹${batchTotal.toFixed(2)}`;

            batch.appendChild(total);
            historySection.appendChild(batch);

        });

    }

    const orderDetailsCard = document
        .getElementById("orderedItems")
        .closest(".tracking-card");

    orderDetailsCard.insertAdjacentElement(
        "afterend",
        historySection
    );

}


// =====================================
// 5. DISPLAY ORDER
// =====================================

function displayOrder(order) {

    currentOrder = order;

    // Table number

    const table =
        `Table ${String(order.tableNumber).padStart(2, "0")}`;

    document.getElementById("tableNumber").textContent = table;

    document.getElementById("orderTable").textContent = table;


    // Order information

    document.getElementById("orderId").textContent =
        order.orderId;

    document.getElementById("currentStatus").textContent =
        order.orderStatus;


    // Customer information

    document.getElementById("customerName").textContent =
        order.customerName;

    document.getElementById("paymentMethod").textContent =
        order.paymentMethod;

    document.getElementById("paymentStatus").textContent =
        order.paymentStatus;


    // Updated total

    document.getElementById("orderTotal").textContent =
        `₹${Number(order.totalAmount).toFixed(2)}`;


    // Ordered items

    displayOrderedItems(order);


    // Additional items history

    displayAdditionalHistory(order);


    // =====================================
    // ORDER MORE / NEW ORDER BUTTON
    // =====================================

    const orderMoreBtn =
        document.getElementById("orderMoreBtn");

    const isOrderClosed =
        order.orderStatus === "Served" ||
        order.orderStatus === "Cancelled" ||
        String(order.paymentStatus || "").toLowerCase() === "paid";

    if (isOrderClosed) {

        orderMoreBtn.disabled = false;
        orderMoreBtn.textContent = "New Order";

        orderMoreBtn.onclick = function () {

            window.location.href =
                `index.html?table=${encodeURIComponent(order.tableNumber)}`;

        };

    } else {

        orderMoreBtn.disabled = false;
        orderMoreBtn.textContent = "+ Order More";

        orderMoreBtn.onclick = function () {

            window.location.href =
                `index.html?table=${encodeURIComponent(order.tableNumber)}&order=${encodeURIComponent(order.orderId)}`;

        };

    }


    // Update progress

    updateProgress(order.orderStatus);

}


// =====================================
// 6. LOAD AND REFRESH ORDER
// =====================================

async function loadOrder() {

    const order = await getOrder();

    if (!order) {

        document.querySelector(".tracking-container").innerHTML = `
            <div class="tracking-card">
                <h2>Order not found</h2>
                <p>We couldn't find this order. Please check your order ID and mobile number.</p>
                <a href="index.html">Return to Menu</a>
            </div>
        `;

        if (refreshInterval) {
            clearInterval(refreshInterval);
        }

        return;

    }

    displayOrder(order);

}


// =====================================
// 7. UPDATE ORDER PROGRESS
// =====================================

function updateProgress(status) {

    const statuses = [
        "Received",
        "Preparing",
        "Ready to Serve",
        "Served"
    ];

    const currentIndex = statuses.indexOf(status);

    const steps = document.querySelectorAll(".progress-step");

    steps.forEach((step, index) => {

        step.classList.remove("completed", "current");

        if (currentIndex === -1) return;

        if (index < currentIndex) {

            step.classList.add("completed");

        } else if (index === currentIndex) {

            step.classList.add("current");

        }

    });

}


// =====================================
// 8. REFRESH ORDER STATUS
// =====================================

document.getElementById("refreshBtn")
    .addEventListener("click", loadOrder);


// =====================================
// 9. AUTOMATIC STATUS REFRESH
// =====================================

refreshInterval = setInterval(loadOrder, 10000);


// =====================================
// 10. INITIALIZE PAGE
// =====================================

if (!orderId) {

    document.getElementById("orderId").textContent =
        "Order ID missing";

    if (refreshInterval) {
        clearInterval(refreshInterval);
    }

} else {

    loadOrder();

}
