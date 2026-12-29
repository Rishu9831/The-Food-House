
// =====================================
// 1. GET ORDERS FROM MONGODB
// =====================================

let ordersCache = [];

function getOrders() {
    return ordersCache;
}

async function loadOrders() {
    try {
        const response = await fetch("/api/orders");

        if (!response.ok) {
            throw new Error("Failed to fetch orders");
        }

        ordersCache = await response.json();

        displayOrders();

    } catch (error) {
        console.error("Error loading orders:", error);
        alert("Unable to load orders from the server.");
    }
}


// =====================================
// 2. DASHBOARD ELEMENTS
// =====================================

const ordersTableBody =
    document.getElementById("ordersTableBody");

const noOrders =
    document.getElementById("noOrders");

const statusFilter =
    document.getElementById("statusFilter");


// =====================================
// 3. UPDATE STATISTICS
// =====================================

function updateStatistics(orders) {

    document.getElementById("totalOrders").textContent =
        orders.length;

    document.getElementById("receivedOrders").textContent =
        orders.filter(order => order.orderStatus === "Received").length;

    document.getElementById("preparingOrders").textContent =
        orders.filter(order => order.orderStatus === "Preparing").length;

    document.getElementById("readyOrders").textContent =
        orders.filter(order => order.orderStatus === "Ready to Serve").length;

    document.getElementById("servedOrders").textContent =
        orders.filter(order => order.orderStatus === "Served").length;
}


// =====================================
// SALES & REVENUE DASHBOARD
// =====================================

function isPaidOrder(order) {
    return (
        order.orderStatus === "Served" &&
        String(order.paymentStatus || "").toLowerCase() === "paid"
    );
}


// Check selected date period
function isWithinSalesPeriod(order, period) {

    if (period === "all") return true;

    const orderDate = new Date(order.createdAt);

    if (Number.isNaN(orderDate.getTime())) {
        return false;
    }

    const now = new Date();

    if (orderDate > now) return false;

    if (period === "today") {
        return orderDate.toDateString() === now.toDateString();
    }

    const days = period === "week" ? 7 : 30;

    const cutoff = new Date(
        now.getTime() - days * 24 * 60 * 60 * 1000
    );

    return orderDate >= cutoff;
}


// Update revenue statistics
function updateSalesDashboard() {

    const allOrders = getOrders();

    const period = document.getElementById("salesPeriod").value;

    const salesOrders = allOrders.filter(order =>
        isPaidOrder(order) &&
        isWithinSalesPeriod(order, period)
    );

    const totalRevenue = salesOrders.reduce(
        (total, order) => total + (Number(order.totalAmount) || 0),
        0
    );

    const totalSalesOrders = salesOrders.length;

    const averageOrderValue = totalSalesOrders > 0
        ? totalRevenue / totalSalesOrders
        : 0;

    document.getElementById("totalRevenue").textContent =
        `₹${totalRevenue.toFixed(2)}`;

    document.getElementById("salesTotalOrders").textContent =
        totalSalesOrders;

    document.getElementById("averageOrderValue").textContent =
        `₹${averageOrderValue.toFixed(2)}`;


    // =====================================
    // BEST-SELLING FOOD ITEMS
    // =====================================

    const itemSales = {};

    salesOrders.forEach(order => {

        (order.items || []).forEach(item => {

            if (!itemSales[item.name]) {
                itemSales[item.name] = 0;
            }

            itemSales[item.name] += Number(item.quantity) || 0;

        });

    });

    const sortedItems = Object.entries(itemSales)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5);

    const bestSellingContainer =
        document.getElementById("bestSellingItems");

    const noBestSellingItems =
        document.getElementById("noBestSellingItems");

    bestSellingContainer.innerHTML = "";

    noBestSellingItems.hidden = sortedItems.length !== 0;

    sortedItems.forEach(([name, quantity]) => {

        const item = document.createElement("div");
        item.className = "best-item";

        const details = document.createElement("div");

        const heading = document.createElement("h4");
        heading.textContent = name;

        const description = document.createElement("p");
        description.textContent = `${quantity} sold`;

        details.append(heading, description);

        const count = document.createElement("strong");
        count.textContent = `${quantity} items`;

        item.append(details, count);

        bestSellingContainer.appendChild(item);

    });


    // =====================================
    // RECENT SALES
    // =====================================

    const recentSalesContainer =
        document.getElementById("recentSales");

    const noRecentSales =
        document.getElementById("noRecentSales");

    recentSalesContainer.innerHTML = "";

    const recentOrders = [...salesOrders]
        .sort((a, b) =>
            new Date(b.createdAt) - new Date(a.createdAt)
        )
        .slice(0, 5);

    noRecentSales.hidden = recentOrders.length !== 0;

    recentOrders.forEach(order => {

        const sale = document.createElement("div");
        sale.className = "recent-sale";

        const details = document.createElement("div");

        const heading = document.createElement("h4");
        heading.textContent = order.orderId;

        const date = document.createElement("p");

        const orderDate = new Date(order.createdAt);

        date.textContent = orderDate.toLocaleString();

        details.append(heading, date);

        const amount = document.createElement("strong");
        amount.textContent =
            `₹${Number(order.totalAmount).toFixed(2)}`;

        sale.append(details, amount);

        recentSalesContainer.appendChild(sale);

    });

}


// =====================================
// SALES PERIOD FILTER
// =====================================

document.getElementById("salesPeriod")
    .addEventListener("change", updateSalesDashboard);


// =====================================
// 4. GET STATUS CLASS
// =====================================

function getStatusClass(status) {

    if (status === "Preparing") return "preparing";

    if (status === "Ready to Serve") return "ready";

    if (status === "Served") return "served";

    if (status === "Cancelled") return "cancelled";

    return "";
}


// =====================================
// 5. DISPLAY ORDERS
// =====================================

function displayOrders() {

    const orders = getOrders();

    updateStatistics(orders);

    updateSalesDashboard();

    ordersTableBody.innerHTML = "";

    const selectedStatus = statusFilter.value;

    const filteredOrders = orders
        .filter(order => {

            return selectedStatus === "All" ||
                order.orderStatus === selectedStatus;

        })
        .sort((a, b) => {

            return new Date(b.createdAt) - new Date(a.createdAt);

        });

    noOrders.hidden = filteredOrders.length !== 0;

    filteredOrders.forEach(order => {

        const row = document.createElement("tr");

        // Order ID
        const idCell = document.createElement("td");

        idCell.className = "order-id";

        idCell.textContent = order.orderId;


        // Customer
        const customerCell = document.createElement("td");

        customerCell.textContent = order.customerName;


        // Table
        const tableCell = document.createElement("td");

        tableCell.textContent =
            `Table ${String(order.tableNumber).padStart(2, "0")}`;


        // Items
        const itemsCell = document.createElement("td");

        const itemCount = order.items.reduce(
            (total, item) => total + item.quantity,
            0
        );

        itemsCell.textContent = `${itemCount} items`;


        // Total
        const totalCell = document.createElement("td");

        totalCell.textContent =
            `₹${Number(order.totalAmount).toFixed(2)}`;


        // Payment Status
        const paymentCell = document.createElement("td");

        const paymentBadge = document.createElement("span");

        const isPaid =
            String(order.paymentStatus || "").toLowerCase() === "paid";

        paymentBadge.textContent = isPaid ? "Paid" : "Not Paid";

        paymentBadge.style.padding = "5px 10px";
        paymentBadge.style.borderRadius = "20px";
        paymentBadge.style.fontSize = "12px";
        paymentBadge.style.fontWeight = "600";

        paymentBadge.style.background = isPaid ? "#dcfce7" : "#fee2e2";
        paymentBadge.style.color = isPaid ? "#166534" : "#991b1b";

        paymentCell.appendChild(paymentBadge);


        // Status
        const statusCell = document.createElement("td");

        const statusBadge = document.createElement("span");

        statusBadge.className =
            `status-badge ${getStatusClass(order.orderStatus)}`;

        statusBadge.textContent = order.orderStatus;

        statusCell.appendChild(statusBadge);


        // View button
        const actionCell = document.createElement("td");

        const viewButton = document.createElement("button");

        viewButton.className = "view-btn";

        viewButton.textContent = "View Details";

        viewButton.addEventListener("click", () => {

            openOrderDetails(order.orderId);

        });

        actionCell.appendChild(viewButton);


        row.append(
            idCell,
            customerCell,
            tableCell,
            itemsCell,
            totalCell,
            paymentCell,
            statusCell,
            actionCell
        );

        ordersTableBody.appendChild(row);

    });

}


// =====================================
// 6. OPEN ORDER DETAILS
// =====================================

function openOrderDetails(orderId) {

    const orders = getOrders();

    const order = orders.find(
        item => item.orderId === orderId
    );

    if (!order) return;

    document.getElementById("modalOrderId").textContent =
        order.orderId;

    const details =
        document.getElementById("modalOrderDetails");

    details.innerHTML = "";


    // Customer information

    const infoGrid = document.createElement("div");

    infoGrid.className = "modal-info-grid";

    const info = [

        ["Customer", order.customerName],

        ["Phone Number", order.phone || order.customerPhone || "Not provided"],

        ["Table", `Table ${String(order.tableNumber).padStart(2, "0")}`],

        ["Payment Method", order.paymentMethod],

        ["Payment Status", order.paymentStatus],

        ["Order Status", order.orderStatus]

    ];

    info.forEach(([label, value]) => {

        const item = document.createElement("div");

        item.className = "modal-info-item";

        const small = document.createElement("small");

        small.textContent = label;

        const strong = document.createElement("strong");

        strong.textContent = value || "-";

        item.append(small, strong);

        infoGrid.appendChild(item);

    });

    details.appendChild(infoGrid);


    // Ordered items

    const itemsHeading = document.createElement("h3");

    itemsHeading.textContent = "Ordered Items";

    details.appendChild(itemsHeading);

    const itemsContainer = document.createElement("div");

    itemsContainer.className = "modal-items";

    order.items.forEach(item => {

        const row = document.createElement("div");

        row.className = "modal-item";

        const name = document.createElement("span");

        name.textContent = `${item.name} × ${item.quantity}`;

        const price = document.createElement("strong");

        price.textContent =
            `₹${item.price * item.quantity}`;

        row.append(name, price);

        itemsContainer.appendChild(row);

    });

    details.appendChild(itemsContainer);


    // Additional items history

    if (
        Array.isArray(order.additionalItems) &&
        order.additionalItems.length > 0
    ) {

        const history = document.createElement("div");

        history.className = "additional-history";

        const heading = document.createElement("h3");

        heading.textContent = "Additional Items History";

        history.appendChild(heading);

        order.additionalItems.forEach((addition, index) => {

            const batchHeading = document.createElement("p");

            const addedDate = new Date(addition.addedAt);

            const dateText = Number.isNaN(addedDate.getTime())
                ? "Date unavailable"
                : addedDate.toLocaleString();

            batchHeading.textContent =
                `Additional Order ${index + 1} — ${dateText}`;

            history.appendChild(batchHeading);

            addition.items.forEach(item => {

                const line = document.createElement("p");

                line.textContent =
                    `${item.name} × ${item.quantity} — ₹${item.price * item.quantity}`;

                history.appendChild(line);

            });

        });

        details.appendChild(history);

    }


    // Instructions

    if (order.instructions) {

        const instructions = document.createElement("p");

        instructions.textContent =
            `Special Instructions: ${order.instructions}`;

        instructions.style.marginTop = "15px";

        details.appendChild(instructions);

    }


    // Bill details

    const bill = document.createElement("div");

    bill.className = "modal-total";

    const billLabel = document.createElement("span");

    billLabel.textContent = "Total Amount";

    const billAmount = document.createElement("strong");

    billAmount.textContent =
        `₹${Number(order.totalAmount).toFixed(2)}`;

    bill.append(billLabel, billAmount);

    details.appendChild(bill);


    // =====================================
    // PAYMENT CONFIRMATION
    // Only after order is Served
    // =====================================

    if (
        order.orderStatus === "Served" &&
        String(order.paymentStatus || "").toLowerCase() !== "paid"
    ) {

        const paymentButton = document.createElement("button");

        paymentButton.textContent = "Mark Payment as Paid";
        paymentButton.className = "view-btn";
        paymentButton.style.marginTop = "15px";
        paymentButton.style.background = "#238044";
        paymentButton.style.color = "white";

        paymentButton.addEventListener("click", () => {

            const confirmed = confirm(
                "Have you verified that the customer has paid?"
            );

            if (!confirmed) return;

            markOrderPaid(order.orderId);

        });

        details.appendChild(paymentButton);

    }


    // Status update control

    const statusControl = document.createElement("div");

    statusControl.className = "modal-status-control";

    const label = document.createElement("label");

    label.textContent = "Update Order Status";

    const select = document.createElement("select");

    select.innerHTML = `
        <option value="Received">Received</option>
        <option value="Preparing">Preparing</option>
        <option value="Ready to Serve">Ready to Serve</option>
        <option value="Served">Served</option>
        <option value="Cancelled">Cancelled</option>
    `;

    select.value = order.orderStatus;

    // Disable status updates for closed orders
    if (
        order.orderStatus === "Served" ||
        order.orderStatus === "Cancelled"
    ) {
        select.disabled = true;
    }

    select.addEventListener("change", () => {

        updateOrderStatus(order.orderId, select.value);

    });

    statusControl.append(label, select);

    details.appendChild(statusControl);


    document.getElementById("orderModal").hidden = false;

}


// =====================================
// 7. MARK PAYMENT AS PAID
// =====================================

async function markOrderPaid(orderId) {

    const order = getOrders().find(
        item => item.orderId === orderId
    );

    if (!order) return;

    // Payment is allowed only after serving
    if (order.orderStatus !== "Served") {
        alert("Payment can only be marked as paid after the order is served.");
        return;
    }

    if (order.orderStatus === "Cancelled") {
        alert("Cancelled orders cannot be marked as paid.");
        return;
    }

    if (String(order.paymentStatus || "").toLowerCase() === "paid") {
        alert("This payment is already marked as paid.");
        return;
    }

    try {

        const response = await fetch(
            `/api/orders/${order._id}/payment`,
            {
                method: "PATCH"
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Payment update failed");
        }

        alert("Payment marked as paid successfully!");

        await loadOrders();

        openOrderDetails(orderId);

    } catch (error) {

        console.error(error);
        alert(error.message || "Unable to update payment status.");

    }
}


// =====================================
// 8. UPDATE ORDER STATUS
// =====================================

async function updateOrderStatus(orderId, newStatus) {

    const order = getOrders().find(
        item => item.orderId === orderId
    );

    if (!order) return;

    if (
        order.orderStatus === "Served" ||
        order.orderStatus === "Cancelled"
    ) {
        alert("This order is closed and cannot be updated.");
        displayOrders();
        return;
    }

    try {

        const response = await fetch(
            `/api/orders/${order._id}/status`,
            {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    orderStatus: newStatus
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Update failed");
        }

        alert("Order status updated successfully!");

        await loadOrders();

        openOrderDetails(orderId);

    } catch (error) {

        console.error(error);
        alert(error.message || "Unable to update order status.");

    }
}


// =====================================
// 9. FILTER ORDERS
// =====================================

statusFilter.addEventListener("change", displayOrders);


// =====================================
// 10. REFRESH ORDERS
// =====================================

document.getElementById("refreshOrdersBtn")
    .addEventListener("click", loadOrders);


// =====================================
// ADMIN LOGOUT
// =====================================

document.getElementById("adminLogoutBtn")
    .addEventListener("click", async () => {

        const logoutBtn = document.getElementById("adminLogoutBtn");

        const confirmed = confirm("Are you sure you want to logout?");

        if (!confirmed) return;

        try {

            logoutBtn.disabled = true;
            logoutBtn.textContent = "Logging out...";

            const response = await fetch("/api/admin/logout", {
                method: "POST"
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Logout failed.");
            }

            window.location.href = "/admin-login.html";

        } catch (error) {

            console.error("Logout error:", error);

            alert(error.message || "Unable to logout. Please try again.");

            logoutBtn.disabled = false;
            logoutBtn.textContent = "↪ Logout";

        }

    });


// =====================================
// 11. CLOSE MODAL
// =====================================

document.getElementById("closeModalBtn")
    .addEventListener("click", () => {

        document.getElementById("orderModal").hidden = true;

    });

document.getElementById("orderModal")
    .addEventListener("click", event => {

        if (event.target.id === "orderModal") {

            document.getElementById("orderModal").hidden = true;

        }

    });


// =====================================
// 12. INITIALIZE DASHBOARD
// =====================================

loadOrders();
