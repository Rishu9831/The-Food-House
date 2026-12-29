
let menuItems = [];

const menuTableBody = document.getElementById("menuTableBody");
const noFoodItems = document.getElementById("noFoodItems");

const foodModal = document.getElementById("foodModal");
const foodForm = document.getElementById("foodForm");

const addFoodBtn = document.getElementById("addFoodBtn");
const closeModalBtn = document.getElementById("closeModalBtn");
const modalTitle = document.getElementById("modalTitle");

// API helper
async function menuRequest(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(options.headers || {})
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Menu operation failed.");
    }

    return data;
}

// Load menu from MongoDB
async function loadMenu() {
    try {
        menuItems = await menuRequest("/api/menu");
        displayMenu();
    } catch (error) {
        console.error(error);
        alert("Unable to load menu: " + error.message);
    }
}

// Display menu items
function displayMenu() {
    const filter = document.getElementById("menuFilter").value;

    let filteredItems = menuItems;

    if (filter === "Available") {
        filteredItems = menuItems.filter(item => item.available !== false);
    } else if (filter === "Unavailable") {
        filteredItems = menuItems.filter(item => item.available === false);
    }

    menuTableBody.innerHTML = "";

    noFoodItems.hidden = filteredItems.length !== 0;

    filteredItems.forEach(food => {
        const row = document.createElement("tr");

        const imageCell = document.createElement("td");
        const image = document.createElement("img");

        image.src = food.image;
        image.alt = food.name;
        image.className = "food-thumb";

        image.onerror = () => {
            image.src = "https://placehold.co/100x100?text=Food";
        };

        imageCell.appendChild(image);

        const nameCell = document.createElement("td");
        nameCell.textContent = food.name;

        const categoryCell = document.createElement("td");
        categoryCell.textContent = food.category;

        const priceCell = document.createElement("td");
        priceCell.textContent = `₹${food.price}`;

        const statusCell = document.createElement("td");
        const status = document.createElement("span");

        const isAvailable = food.available !== false;

        status.className = isAvailable
            ? "status available"
            : "status unavailable";

        status.textContent = isAvailable
            ? "Available"
            : "Unavailable";

        statusCell.appendChild(status);

        const actionCell = document.createElement("td");

        const editButton = document.createElement("button");
        editButton.className = "action-btn edit-btn";
        editButton.textContent = "Edit";
        editButton.addEventListener("click", () => editFood(food.id));

        const toggleButton = document.createElement("button");
        toggleButton.className = "action-btn toggle-btn";
        toggleButton.textContent = isAvailable ? "Disable" : "Enable";
        toggleButton.addEventListener("click", () => toggleAvailability(food.id));

        const deleteButton = document.createElement("button");
        deleteButton.className = "action-btn delete-btn";
        deleteButton.textContent = "Delete";
        deleteButton.addEventListener("click", () => deleteFood(food.id));

        actionCell.appendChild(editButton);
        actionCell.appendChild(toggleButton);
        actionCell.appendChild(deleteButton);

        row.appendChild(imageCell);
        row.appendChild(nameCell);
        row.appendChild(categoryCell);
        row.appendChild(priceCell);
        row.appendChild(statusCell);
        row.appendChild(actionCell);

        menuTableBody.appendChild(row);
    });

    updateStatistics();
}

// Update statistics
function updateStatistics() {
    const available = menuItems.filter(
        item => item.available !== false
    ).length;

    const unavailable = menuItems.length - available;

    document.getElementById("totalFoodItems").textContent = menuItems.length;
    document.getElementById("availableFoodItems").textContent = available;
    document.getElementById("unavailableFoodItems").textContent = unavailable;
}

// Open add food modal
addFoodBtn.addEventListener("click", () => {
    foodForm.reset();
    document.getElementById("foodId").value = "";
    modalTitle.textContent = "Add Food Item";
    foodModal.hidden = false;
});

// Close modal
closeModalBtn.addEventListener("click", () => {
    foodModal.hidden = true;
});

foodModal.addEventListener("click", event => {
    if (event.target === foodModal) {
        foodModal.hidden = true;
    }
});

// Add or edit food item
foodForm.addEventListener("submit", async event => {
    event.preventDefault();

    const idValue = document.getElementById("foodId").value;

    const name = document.getElementById("foodName").value.trim();
    const category = document.getElementById("foodCategory").value;
    const price = Number(document.getElementById("foodPrice").value);
    const description = document.getElementById("foodDescription").value.trim();
    const image = document.getElementById("foodImage").value.trim();

    if (
        !name ||
        !category ||
        !description ||
        !image ||
        !Number.isFinite(price) ||
        price <= 0
    ) {
        alert("Please enter valid food item details.");
        return;
    }

    const foodData = {
        name,
        category,
        price,
        description,
        image
    };

    try {
        if (idValue) {
            await menuRequest(`/api/menu/${idValue}`, {
                method: "PUT",
                body: JSON.stringify(foodData)
            });

            alert("Food item updated successfully!");
        } else {
            const nextId = menuItems.length > 0
                ? Math.max(...menuItems.map(item => Number(item.id) || 0)) + 1
                : 1;

            await menuRequest("/api/menu", {
                method: "POST",
                body: JSON.stringify({
                    id: nextId,
                    ...foodData,
                    available: true
                })
            });

            alert("Food item added successfully!");
        }

        await loadMenu();

        foodModal.hidden = true;
        foodForm.reset();

    } catch (error) {
        alert(error.message);
    }
});

// Edit food item
function editFood(foodId) {
    const food = menuItems.find(item => Number(item.id) === Number(foodId));

    if (!food) return;

    document.getElementById("foodId").value = food.id;
    document.getElementById("foodName").value = food.name;
    document.getElementById("foodCategory").value = food.category;
    document.getElementById("foodPrice").value = food.price;
    document.getElementById("foodDescription").value = food.description;
    document.getElementById("foodImage").value = food.image;

    modalTitle.textContent = "Edit Food Item";
    foodModal.hidden = false;
}

// Delete food item
async function deleteFood(foodId) {
    const confirmDelete = confirm(
        "Are you sure you want to delete this food item?"
    );

    if (!confirmDelete) return;

    try {
        await menuRequest(`/api/menu/${foodId}`, {
            method: "DELETE"
        });

        await loadMenu();

        alert("Food item deleted successfully!");

    } catch (error) {
        alert(error.message);
    }
}

// Toggle availability
async function toggleAvailability(foodId) {
    const food = menuItems.find(
        item => Number(item.id) === Number(foodId)
    );

    if (!food) return;

    try {
        await menuRequest(`/api/menu/${foodId}/availability`, {
            method: "PATCH",
            body: JSON.stringify({
                available: food.available === false
            })
        });

        await loadMenu();

    } catch (error) {
        alert(error.message);
    }
}

// Menu filter
document.getElementById("menuFilter").addEventListener("change", displayMenu);

// Initialize
loadMenu();
