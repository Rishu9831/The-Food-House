

// Preserve table number when opening Track My Order

const currentParams = new URLSearchParams(window.location.search);

const currentTable = currentParams.get("table");
const currentOrder = currentParams.get("order");

const trackOrderLink = document.getElementById("trackOrderLink");

const trackParams = new URLSearchParams();

if (currentTable) {
    trackParams.set("table", currentTable);
}

if (currentOrder) {
    trackParams.set("order", currentOrder);
}

if (trackParams.toString()) {
    trackOrderLink.href = `track-order.html?${trackParams.toString()}`;
}
// =====================================
// 1. TABLE NUMBER DETECTION
// =====================================

const urlParams = new URLSearchParams(window.location.search);

const tableNumber = urlParams.get("table");
const existingOrderId = urlParams.get("order");

const tableElement = document.getElementById("tableNumber");


// =====================================
// 2. CHECK TABLE USING MONGODB
// =====================================

async function checkTableAvailability() {
    if (!tableNumber) {
        tableElement.textContent = "Table 05 (Demo)";
        return true;
    }

    if (!/^[1-9]\d*$/.test(tableNumber)) {
        tableElement.textContent = "Invalid Table";
        showTableUnavailable("Invalid table number.");
        return false;
    }

    try {
        const response = await fetch("/api/tables");

        if (!response.ok) {
            throw new Error("Unable to check table availability.");
        }

        const savedTables = await response.json();

        const selectedTable = savedTables.find(
            table => Number(table.number) === Number(tableNumber)
        );

        if (!selectedTable || selectedTable.active === false) {
            tableElement.textContent = "Table Unavailable";

            showTableUnavailable(
                "This table is currently inactive or does not exist."
            );

            return false;
        }

        tableElement.textContent =
            `Table ${tableNumber.padStart(2, "0")}`;

        return true;

    } catch (error) {
        console.error("Table checking error:", error);

        showTableUnavailable(
            "Unable to verify your table. Please try again later."
        );

        return false;
    }
}


// =====================================
// SHOW TABLE UNAVAILABLE MESSAGE
// =====================================

function showTableUnavailable(message) {
    document.body.innerHTML = `
        <div style="
            text-align: center;
            padding: 100px 20px;
            font-family: Arial, sans-serif;
        ">
            <h1>Table Unavailable</h1>
            <p>${message}</p>
            <p>Please contact the restaurant staff.</p>
        </div>
    `;
}


// =====================================
// 3. CART DATA
// =====================================

let cart = [];

try {
    cart = JSON.parse(localStorage.getItem("foodHouseCart")) || [];

    if (!Array.isArray(cart)) {
        cart = [];
    }
} catch (error) {
    cart = [];
}


// =====================================
// 4. DISPLAY FOOD ITEMS
// =====================================

const foodGrid = document.getElementById("foodGrid");
const itemCount = document.getElementById("itemCount");
const noResults = document.getElementById("noResults");

function displayFood(items) {
    items = items.filter(food => food.available !== false);

    foodGrid.innerHTML = "";

    itemCount.textContent = `${items.length} items`;

    noResults.hidden = items.length !== 0;

    items.forEach(food => {
        const card = document.createElement("div");
        card.className = "food-card";

        const image = document.createElement("img");
        image.className = "food-image";
        image.src = food.image;
        image.alt = food.name;
        image.loading = "lazy";

        image.onerror = () => {
            image.src = "https://placehold.co/600x400?text=Food+Image";
        };

        const content = document.createElement("div");
        content.className = "food-content";

        const category = document.createElement("span");
        category.className = "food-category";
        category.textContent = food.category;

        const name = document.createElement("h3");
        name.textContent = food.name;

        const description = document.createElement("p");
        description.className = "food-description";
        description.textContent = food.description;

        const bottom = document.createElement("div");
        bottom.className = "food-bottom";

        const price = document.createElement("span");
        price.className = "food-price";
        price.textContent = `₹${food.price}`;

        const addButton = document.createElement("button");
        addButton.className = "add-btn";
        addButton.textContent = "+ Add";

        addButton.addEventListener("click", () => {
            addToCart(food.id);
        });

        bottom.appendChild(price);
        bottom.appendChild(addButton);

        content.appendChild(category);
        content.appendChild(name);
        content.appendChild(description);
        content.appendChild(bottom);

        card.appendChild(image);
        card.appendChild(content);

        foodGrid.appendChild(card);
    });
}


// =====================================
// 5. CATEGORY FILTER
// =====================================

const categoryButtons = document.querySelectorAll(".category-btn");

let selectedCategory = "All";

categoryButtons.forEach(button => {
    button.addEventListener("click", () => {
        categoryButtons.forEach(btn => {
            btn.classList.remove("active");
        });

        button.classList.add("active");

        selectedCategory = button.dataset.category;

        filterFood();
    });
});


// =====================================
// 6. SEARCH FOOD
// =====================================

const searchInput = document.getElementById("searchInput");

searchInput.addEventListener("input", filterFood);

function filterFood() {
    const searchText = searchInput.value.toLowerCase().trim();

    const filteredItems = foodItems.filter(food => {
        if (food.available === false) return false;

        const matchesCategory =
            selectedCategory === "All" ||
            food.category === selectedCategory;

        const matchesSearch =
            food.name.toLowerCase().includes(searchText) ||
            food.category.toLowerCase().includes(searchText);

        return matchesCategory && matchesSearch;
    });

    displayFood(filteredItems);
}


// =====================================
// 7. ADD FOOD TO CART
// =====================================

function addToCart(foodId) {
    const existingItem = cart.find(
        item => Number(item.id) === Number(foodId)
    );

    if (existingItem) {
        existingItem.quantity++;
    } else {
        cart.push({
            id: foodId,
            quantity: 1
        });
    }

    saveCart();
    updateCartDisplay();
}


// =====================================
// 8. SAVE CART
// =====================================

function saveCart() {
    localStorage.setItem(
        "foodHouseCart",
        JSON.stringify(cart)
    );
}


// =====================================
// 9. UPDATE CART DISPLAY
// =====================================

const cartBar = document.getElementById("cartBar");
const cartItemCount = document.getElementById("cartItemCount");
const cartTotal = document.getElementById("cartTotal");

function updateCartDisplay() {
    let totalItems = 0;
    let totalPrice = 0;

    cart.forEach(item => {
        const food = foodItems.find(
            food => Number(food.id) === Number(item.id)
        );

        if (!food) return;

        totalItems += item.quantity;
        totalPrice += food.price * item.quantity;
    });

    cartItemCount.textContent =
        `${totalItems} ${totalItems === 1 ? "item" : "items"}`;

    cartTotal.textContent = `₹${totalPrice}`;

    cartBar.hidden = totalItems === 0;
}


// =====================================
// 10. VIEW CART
// =====================================

document.getElementById("viewCartBtn").addEventListener("click", () => {
    const params = new URLSearchParams();

    if (tableNumber) {
        params.set("table", tableNumber);
    }

    if (existingOrderId) {
        params.set("order", existingOrderId);
    }

    window.location.href = `cart.html?${params.toString()}`;
});


// =====================================
// 11. INITIALIZE WEBSITE
// =====================================

async function initializeWebsite() {
    try {
        // Wait for menu-data.js to load MongoDB menu.
        await menuDataReady;

        // Verify table before displaying the menu.
        const tableIsAvailable = await checkTableAvailability();

        if (!tableIsAvailable) return;

        displayFood(foodItems);
        updateCartDisplay();

    } catch (error) {
        console.error("Website initialization failed:", error);

        if (foodGrid) {
            foodGrid.innerHTML = `
                <p>Unable to load the menu. Please refresh the page.</p>
            `;
        }
    }
}

initializeWebsite();
