
// =====================================
// 1. LOAD TABLE DATA FROM MONGODB
// =====================================

let restaurantTables = [];

async function tableRequest(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(options.headers || {})
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Table operation failed.");
    }

    return data;
}

async function loadTables() {
    try {
        restaurantTables = await tableRequest("/api/tables");
        restaurantTables.sort((a, b) => a.number - b.number);
        displayTables();
    } catch (error) {
        console.error(error);
        alert("Unable to load tables: " + error.message);
    }
}


// =====================================
// 2. GENERATE CUSTOMER MENU URL
// =====================================

function getTableURL(tableNumber) {
    const menuURL = new URL("index.html", window.location.href);
    menuURL.searchParams.set("table", tableNumber);

    return menuURL.href;
}


// =====================================
// 3. GENERATE QR CODE URL
// =====================================

function getQRCodeURL(tableNumber) {
    const customerURL = getTableURL(tableNumber);

    return `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(customerURL)}`;
}


// =====================================
// 4. DISPLAY TABLES
// =====================================

const tablesContainer = document.getElementById("tablesContainer");
const noTables = document.getElementById("noTables");

function displayTables() {
    const filter = document.getElementById("tableFilter").value;

    let filteredTables = restaurantTables;

    if (filter === "Active") {
        filteredTables = restaurantTables.filter(
            table => table.active !== false
        );
    } else if (filter === "Inactive") {
        filteredTables = restaurantTables.filter(
            table => table.active === false
        );
    }

    tablesContainer.innerHTML = "";

    noTables.hidden = filteredTables.length !== 0;

    filteredTables.forEach(table => {
        const isActive = table.active !== false;

        const card = document.createElement("div");
        card.className = "table-card";

        const heading = document.createElement("h3");
        heading.textContent = `Table ${String(table.number).padStart(2, "0")}`;

        const description = document.createElement("p");
        description.textContent = "Scan to view menu and order";

        const qrContainer = document.createElement("div");
        qrContainer.className = "qr-container";

        const qrImage = document.createElement("img");
        qrImage.src = getQRCodeURL(table.number);
        qrImage.alt = `QR Code for Table ${table.number}`;

        qrContainer.appendChild(qrImage);

        const status = document.createElement("span");

        status.className = isActive
            ? "table-status active"
            : "table-status inactive";

        status.textContent = isActive ? "Active" : "Inactive";

        const actions = document.createElement("div");
        actions.className = "table-actions";

        // Download QR button
        const downloadButton = document.createElement("button");
        downloadButton.className = "action-btn download-btn";
        downloadButton.textContent = "Download QR";

        downloadButton.addEventListener("click", () => {
            downloadQR(table.number);
        });

        // Print QR button
        const printButton = document.createElement("button");
        printButton.className = "action-btn print-btn";
        printButton.textContent = "Print QR";

        printButton.addEventListener("click", () => {
            printQR(table.number);
        });

        // Activate/deactivate button
        const toggleButton = document.createElement("button");
        toggleButton.className = "action-btn toggle-btn";
        toggleButton.textContent = isActive ? "Deactivate" : "Activate";

        toggleButton.addEventListener("click", () => {
            toggleTable(table.number);
        });

        // Delete button
        const deleteButton = document.createElement("button");
        deleteButton.className = "action-btn delete-btn";
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", () => {
            deleteTable(table.number);
        });

        actions.appendChild(downloadButton);
        actions.appendChild(printButton);
        actions.appendChild(toggleButton);
        actions.appendChild(deleteButton);

        card.appendChild(heading);
        card.appendChild(description);
        card.appendChild(qrContainer);
        card.appendChild(status);
        card.appendChild(actions);

        tablesContainer.appendChild(card);
    });

    updateTableStatistics();
}


// =====================================
// 5. UPDATE TABLE STATISTICS
// =====================================

function updateTableStatistics() {
    const activeCount = restaurantTables.filter(
        table => table.active !== false
    ).length;

    const inactiveCount = restaurantTables.length - activeCount;

    document.getElementById("totalTables").textContent =
        restaurantTables.length;

    document.getElementById("activeTables").textContent =
        activeCount;

    document.getElementById("inactiveTables").textContent =
        inactiveCount;
}


// =====================================
// 6. OPEN ADD TABLE MODAL
// =====================================

const tableModal = document.getElementById("tableModal");
const tableForm = document.getElementById("tableForm");

document.getElementById("addTableBtn").addEventListener("click", () => {
    tableForm.reset();
    tableModal.hidden = false;
});


// =====================================
// 7. CLOSE MODAL
// =====================================

document.getElementById("closeModalBtn").addEventListener("click", () => {
    tableModal.hidden = true;
});

tableModal.addEventListener("click", event => {
    if (event.target === tableModal) {
        tableModal.hidden = true;
    }
});


// =====================================
// 8. ADD NEW TABLE TO MONGODB
// =====================================

tableForm.addEventListener("submit", async event => {
    event.preventDefault();

    const tableNumber = Number(
        document.getElementById("tableNumberInput").value
    );

    if (!Number.isSafeInteger(tableNumber) || tableNumber < 1) {
        alert("Please enter a valid table number.");
        return;
    }

    const alreadyExists = restaurantTables.some(
        table => Number(table.number) === tableNumber
    );

    if (alreadyExists) {
        alert("This table number already exists!");
        return;
    }

    try {
        await tableRequest("/api/tables", {
            method: "POST",
            body: JSON.stringify({
                number: tableNumber
            })
        });

        await loadTables();

        tableModal.hidden = true;
        tableForm.reset();

        alert(`Table ${tableNumber} added successfully!`);

    } catch (error) {
        alert(error.message);
    }
});


// =====================================
// 9. ACTIVATE / DEACTIVATE TABLE
// =====================================

async function toggleTable(tableNumber) {
    const table = restaurantTables.find(
        item => item.number === tableNumber
    );

    if (!table) return;

    try {
        await tableRequest(
            `/api/tables/${tableNumber}/availability`,
            {
                method: "PATCH",
                body: JSON.stringify({
                    active: table.active === false
                })
            }
        );

        await loadTables();

    } catch (error) {
        alert(error.message);
    }
}


// =====================================
// 10. DELETE TABLE
// =====================================

async function deleteTable(tableNumber) {
    const confirmed = confirm(
        `Are you sure you want to delete Table ${tableNumber}?`
    );

    if (!confirmed) return;

    try {
        await tableRequest(`/api/tables/${tableNumber}`, {
            method: "DELETE"
        });

        await loadTables();

        alert(`Table ${tableNumber} deleted successfully!`);

    } catch (error) {
        alert(error.message);
    }
}


// =====================================
// 11. DOWNLOAD QR CODE
// =====================================

function downloadQR(tableNumber) {
    const qrURL = getQRCodeURL(tableNumber);

    const link = document.createElement("a");

    link.href = qrURL;
    link.download = `FoodHouse-Table-${tableNumber}-QR.png`;
    link.target = "_blank";
    link.rel = "noopener";

    document.body.appendChild(link);

    link.click();

    link.remove();
}


// =====================================
// 12. PRINT QR CODE
// =====================================

function printQR(tableNumber) {
    const qrURL = getQRCodeURL(tableNumber);

    const printWindow = window.open("", "_blank");

    if (!printWindow) {
        alert("Please allow pop-ups to print the QR code.");
        return;
    }

    printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Table ${tableNumber} QR Code</title>

            <style>
                body {
                    font-family: Arial, sans-serif;
                    text-align: center;
                    padding: 40px;
                }

                img {
                    width: 250px;
                    height: 250px;
                }

                h2 {
                    margin-bottom: 10px;
                }

                p {
                    color: #555;
                }
            </style>
        </head>

        <body>
            <h2>The Food House</h2>
            <h3>Table ${tableNumber}</h3>

            <img id="qrImage" src="${qrURL}" alt="Table QR Code">

            <p>Scan to view our menu and place your order.</p>

            <script>
                document.getElementById("qrImage").onload = function() {
                    window.print();
                };

                document.getElementById("qrImage").onerror = function() {
                    document.body.innerHTML =
                        "<h3>Unable to load QR code. Please try again.</h3>";
                };
            <\/script>
        </body>
        </html>
    `);

    printWindow.document.close();
}


// =====================================
// 13. TABLE FILTER
// =====================================

document.getElementById("tableFilter").addEventListener(
    "change",
    displayTables
);


// =====================================
// 14. INITIALIZE
// =====================================

loadTables();
