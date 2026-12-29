
// =====================================
// 1. GET TABLE NUMBER AND URL PARAMETERS
// =====================================

const cartUrlParams = new URLSearchParams(window.location.search);

const tableNumber = cartUrlParams.get("table");
const existingOrderId = cartUrlParams.get("order");

const tableElement = document.getElementById("tableNumber");

if (tableNumber && /^[1-9]\d*$/.test(tableNumber)) {
    tableElement.textContent =
        `Table ${tableNumber.padStart(2, "0")}`;
} else if (!tableNumber) {
    tableElement.textContent = "Table 05 (Demo)";
} else {
    tableElement.textContent = "Invalid Table";
}


// =====================================
// 2. PREPARE MENU URL
// =====================================

let menuURL = "index.html";

const menuParams = new URLSearchParams();

if (tableNumber) {
    menuParams.set("table", tableNumber);
}

if (existingOrderId) {
    menuParams.set("order", existingOrderId);
}

if (menuParams.toString()) {
    menuURL += `?${menuParams.toString()}`;
}

// Update ALL menu navigation links
document.getElementById("exploreMenu").href = menuURL;
document.getElementById("exploreMenuEmpty").href = menuURL;
document.getElementById("continueShopping").href = menuURL;


// =====================================
// 3. GET SAVED CART
// =====================================

let cartItems = [];

try {
    cartItems = JSON.parse(
        localStorage.getItem("foodHouseCart")
    ) || [];

    if (!Array.isArray(cartItems)) {
        cartItems = [];
    }

} catch (error) {
    cartItems = [];
}


// =====================================
// 4. GET CART ELEMENTS
// =====================================

const cartContainer = document.getElementById("cartItems");
const emptyCart = document.getElementById("emptyCart");


// =====================================
// 5. DISPLAY CART ITEMS
// =====================================

function displayCart() {

    cartContainer.innerHTML = "";

    if (cartItems.length === 0) {

        emptyCart.hidden = false;
        cartContainer.hidden = true;

        updateBill();
        return;
    }

    emptyCart.hidden = true;
    cartContainer.hidden = false;

    cartItems.forEach(item => {

        const food = foodItems.find(
            food => Number(food.id) === Number(item.id)
        );

        if (!food) return;

        const cartItem = document.createElement("div");
        cartItem.className = "cart-item";

        const image = document.createElement("img");
        image.src = food.image;
        image.alt = food.name;

        const info = document.createElement("div");
        info.className = "cart-item-info";

        const name = document.createElement("h3");
        name.textContent = food.name;

        const price = document.createElement("p");
        price.textContent = `₹${food.price} per item`;

        const controls = document.createElement("div");
        controls.className = "quantity-controls";

        const decreaseBtn = document.createElement("button");
        decreaseBtn.textContent = "-";

        decreaseBtn.addEventListener("click", () => {
            changeQuantity(food.id, -1);
        });

        const quantity = document.createElement("span");
        quantity.textContent = item.quantity;

        const increaseBtn = document.createElement("button");
        increaseBtn.textContent = "+";

        increaseBtn.addEventListener("click", () => {
            changeQuantity(food.id, 1);
        });

        controls.append(
            decreaseBtn,
            quantity,
            increaseBtn
        );

        info.append(name, price, controls);

        const right = document.createElement("div");
        right.className = "cart-item-right";

        const itemTotal = document.createElement("div");
        itemTotal.className = "cart-item-price";

        itemTotal.textContent =
            `₹${food.price * item.quantity}`;

        const removeBtn = document.createElement("button");
        removeBtn.className = "remove-btn";
        removeBtn.textContent = "Remove";

        removeBtn.addEventListener("click", () => {
            removeItem(food.id);
        });

        right.append(itemTotal, removeBtn);

        cartItem.append(image, info, right);

        cartContainer.appendChild(cartItem);

    });

    updateBill();
}


// =====================================
// 6. CHANGE QUANTITY
// =====================================

function changeQuantity(foodId, change) {

    const item = cartItems.find(
        item => Number(item.id) === Number(foodId)
    );

    if (!item) return;

    item.quantity += change;

    if (item.quantity <= 0) {
        removeItem(foodId);
        return;
    }

    saveCart();
    displayCart();
}


// =====================================
// 7. REMOVE ITEM
// =====================================

function removeItem(foodId) {

    cartItems = cartItems.filter(
        item => Number(item.id) !== Number(foodId)
    );

    saveCart();
    displayCart();
}


// =====================================
// 8. SAVE UPDATED CART
// =====================================

function saveCart() {

    localStorage.setItem(
        "foodHouseCart",
        JSON.stringify(cartItems)
    );
}


// =====================================
// 9. CALCULATE BILL
// =====================================

function updateBill() {

    let subtotal = 0;
    let totalItems = 0;

    cartItems.forEach(item => {

        const food = foodItems.find(
            food => Number(food.id) === Number(item.id)
        );

        if (!food) return;

        subtotal += food.price * item.quantity;
        totalItems += item.quantity;

    });

    const tax = subtotal * 0.05;
    const grandTotal = subtotal + tax;

    document.getElementById("totalItems").textContent =
        `${totalItems} items`;

    document.getElementById("subtotal").textContent =
        `₹${subtotal.toFixed(2)}`;

    document.getElementById("tax").textContent =
        `₹${tax.toFixed(2)}`;

    document.getElementById("grandTotal").textContent =
        `₹${grandTotal.toFixed(2)}`;
}


// =====================================
// 10. CHECKOUT BUTTON
// =====================================

document.getElementById("checkoutBtn").addEventListener(
    "click",
    () => {

        if (cartItems.length === 0) {
            alert("Please add some food items first.");
            return;
        }

        const params = new URLSearchParams();

        if (tableNumber) {
            params.set("table", tableNumber);
        }

        if (existingOrderId) {
            params.set("order", existingOrderId);
        }

        window.location.href =
            `checkout.html?${params.toString()}`;

    }
);


// =====================================
// 11. INITIALIZE CART PAGE
// =====================================

async function initializeCart() {

    try {

        await menuDataReady;

        displayCart();

    } catch (error) {

        console.error("Cart initialization failed:", error);

        cartContainer.innerHTML =
            "<p>Unable to load food details. Please refresh the page.</p>";

    }
}

initializeCart();
